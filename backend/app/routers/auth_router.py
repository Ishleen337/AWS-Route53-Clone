import hmac
import json
import logging
import secrets
import smtplib
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import (
    create_session_token,
    get_current_user,
    hash_password,
    utc_now_iso, 
    verify_password,
)
from app.config import get_email_settings
from app.database import db_session
from app.schemas import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    SendOtpRequest,
    SendOtpResponse,
    UserResponse,
    VerifyOtpRequest,
    VerifyOtpResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _build_otp_html(code: str, account_name: str) -> str:
    greeting_name = account_name or "AWS Customer"
    return f"""\
    <html>
      <body style="font-family: Arial, sans-serif; color: #16191f; line-height: 1.5;">
        <div style="max-width: 520px; margin: 0 auto; border: 1px solid #d5dbdb; border-radius: 8px; padding: 24px;">
          <h2 style="margin-top: 0; color: #232f3e;">Confirm you are you</h2>
          <p>Hello {greeting_name},</p>
          <p>Enter the following verification code to confirm your email address:</p>
          <div style="background: #f8f9fa; border: 1px solid #d5dbdb; border-radius: 6px; padding: 14px; text-align: center; font-size: 26px; font-weight: bold; letter-spacing: 6px; font-family: monospace;">
            {code}
          </div>
          <p style="font-size: 12px; color: #5f6b7a; margin-top: 16px;">
            This verification code expires in 10 minutes.
          </p>
        </div>
      </body>
    </html>
    """


def _send_otp_email_smtp(
    recipient: str, code: str, account_name: str, cfg: dict
) -> None:
    msg = EmailMessage()
    msg["Subject"] = f"AWS Email Verification Code: {code}"
    msg["From"] = cfg["smtp_from"]
    msg["To"] = recipient
    greeting_name = account_name or "AWS Customer"
    msg.set_content(
        f"Hello {greeting_name},\n\n"
        f"Thank you for signing up for AWS (Route 53 Clone).\n"
        f"Your email verification code is: {code}\n\n"
        f"This code expires in 10 minutes.\n"
    )
    msg.add_alternative(_build_otp_html(code, account_name), subtype="html")
    if cfg["smtp_port"] == 465:
        with smtplib.SMTP_SSL(cfg["smtp_host"], cfg["smtp_port"], timeout=15) as server:
            server.login(cfg["smtp_user"], cfg["smtp_password"])
            server.send_message(msg)
    else:
        with smtplib.SMTP(cfg["smtp_host"], cfg["smtp_port"], timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(cfg["smtp_user"], cfg["smtp_password"])
            server.send_message(msg)


def _send_otp_email_resend(
    recipient: str, code: str, account_name: str, cfg: dict
) -> None:
    payload = json.dumps(
        {
            "from": cfg["resend_from"],
            "to": [recipient],
            "subject": f"AWS Email Verification Code: {code}",
            "html": _build_otp_html(code, account_name),
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=payload,
        headers={
            "Authorization": f"Bearer {cfg['resend_api_key']}",
            "Content-Type": "application/json",
            "User-Agent": "aws-route53-clone/1.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        if resp.status >= 400:
            raise RuntimeError(f"Resend API returned status {resp.status}")


def _send_otp_email_brevo(
    recipient: str, code: str, account_name: str, cfg: dict
) -> None:
    payload = json.dumps(
        {
            "sender": {"name": "AWS Route 53 Clone", "email": cfg["brevo_from"]},
            "to": [{"email": recipient}],
            "subject": f"AWS Email Verification Code: {code}",
            "htmlContent": _build_otp_html(code, account_name),
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=payload,
        headers={
            "api-key": cfg["brevo_api_key"],
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        if resp.status >= 400:
            raise RuntimeError(f"Brevo API returned status {resp.status}")


@router.post("/send-otp", response_model=SendOtpResponse)
def send_otp(payload: SendOtpRequest):
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@", 1)[-1]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Enter a valid email address.",
        )

    with db_session() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE lower(email) = lower(?)",
            (email,),
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An AWS account with this email address already exists. Sign in instead.",
            )

        code = f"{secrets.randbelow(900000) + 100000}"
        now = datetime.now(timezone.utc).replace(microsecond=0)
        expires_at = (now + timedelta(minutes=10)).isoformat()

        conn.execute(
            """
            INSERT INTO otp_codes (email, code, expires_at, verified, created_at)
            VALUES (?, ?, ?, 0, ?)
            ON CONFLICT(email) DO UPDATE SET
                code = excluded.code,
                expires_at = excluded.expires_at,
                verified = 0,
                created_at = excluded.created_at
            """,
            (email, code, expires_at, now.isoformat()),
        )

    cfg = get_email_settings()

    if cfg.get("brevo_api_key") and cfg.get("brevo_from"):
        try:
            _send_otp_email_brevo(email, code, payload.account_name.strip(), cfg)
            return SendOtpResponse(
                message=f"Verification code sent to {email}.",
                sent_via="brevo",
                preview_code=None,
            )
        except Exception as exc:
            logger.exception("Brevo send failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to deliver verification email via Brevo. Check BREVO_API_KEY and BREVO_FROM.",
            )

    if cfg["resend_api_key"]:
        try:
            _send_otp_email_resend(email, code, payload.account_name.strip(), cfg)
            return SendOtpResponse(
                message=f"Verification code sent to {email}.",
                sent_via="resend",
                preview_code=None,
            )
        except Exception as exc:
            logger.exception("Resend send failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to deliver verification email via Resend. Check RESEND_API_KEY.",
            )

    if cfg["smtp_host"] and cfg["smtp_user"] and cfg["smtp_password"]:
        try:
            _send_otp_email_smtp(email, code, payload.account_name.strip(), cfg)
            return SendOtpResponse(
                message=f"Verification code sent to {email}.",
                sent_via="smtp",
                preview_code=None,
            )
        except Exception as exc:
            logger.exception("SMTP send failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to deliver verification email via SMTP. Check SMTP settings.",
            )

    logger.info("Simulated AWS OTP email for %s -> Verification code: %s", email, code)
    print(f"[AWS Route53 Clone] Verification OTP for {email}: {code}")
    return SendOtpResponse(
        message=f"Verification code generated for {email}.",
        sent_via="mock",
        preview_code=code,
    )


@router.post("/verify-otp", response_model=VerifyOtpResponse)
def verify_otp(payload: VerifyOtpRequest):
    email = payload.email.strip().lower()
    code = payload.code.strip()

    with db_session() as conn:
        row = conn.execute(
            "SELECT code, expires_at FROM otp_codes WHERE email = ?",
            (email,),
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No verification code found for this email. Request a new code.",
            )

        expires_at = datetime.fromisoformat(row["expires_at"])
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verification code has expired. Please request a new code.",
            )

        if not hmac.compare_digest(row["code"], code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The verification code you entered is incorrect. Please try again.",
            )

        conn.execute(
            "UPDATE otp_codes SET verified = 1 WHERE email = ?",
            (email,),
        )

    return VerifyOtpResponse(verified=True, message="Email address verified.")


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    username = payload.username.strip()
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT id, account_id, username, email, password_hash, role, created_at
            FROM users
            WHERE lower(username) = lower(?) OR lower(email) = lower(?)
            """,
            (username, username),
        ).fetchone()
        if not row or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Your authentication information is incorrect. Please try again.",
            )

    token, expires_at = create_session_token(row["id"])
    return AuthResponse(
        token=token,
        expires_at=expires_at,
        user=UserResponse(
            id=row["id"],
            account_id=row["account_id"],
            username=row["username"],
            email=row["email"],
            role=row["role"],
            created_at=row["created_at"],
        ),
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    username = payload.username.strip()
    email = payload.email.strip()
    now = utc_now_iso()
    user_id = str(uuid.uuid4())
    pw_hash = hash_password(payload.password)

    with db_session() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE lower(username) = lower(?) OR lower(email) = lower(?)",
            (username, email),
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An IAM user or email with that identifier already exists.",
            )
        conn.execute(
            """
            INSERT INTO users (id, account_id, username, email, password_hash, role, created_at)
            VALUES (?, '1234-5678-9012', ?, ?, ?, ?, ?)
            """,
            (user_id, username, email, pw_hash, payload.role, now),
        )

    token, expires_at = create_session_token(user_id)
    return AuthResponse(
        token=token,
        expires_at=expires_at,
        user=UserResponse(
            id=user_id,
            account_id="1234-5678-9012",
            username=username,
            email=email,
            role=payload.role,
            created_at=now,
        ),
    )


@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (current_user["token"],))
    return {"message": "Signed out successfully."}


@router.get("/me", response_model=UserResponse)
def me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        account_id=current_user["account_id"],
        username=current_user["username"],
        email=current_user["email"],
        role=current_user["role"],
        created_at=current_user["created_at"],
    )
