import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"
load_dotenv(ENV_FILE)

DATABASE_PATH = os.getenv("DATABASE_PATH", str(BASE_DIR / "route53.db"))
SESSION_TTL_HOURS = int(os.getenv("SESSION_TTL_HOURS", "168"))  # 7 days

_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000",
)
CORS_ORIGINS = [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]
ALLOW_ORIGIN_REGEX = os.getenv("CORS_ORIGIN_REGEX", r"https://.*\.vercel\.app")


def get_email_settings() -> dict:
    """Reload .env if present so SMTP/Resend changes apply without requiring server restart."""
    if ENV_FILE.exists():
        load_dotenv(ENV_FILE, override=True)
    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").replace(" ", "").strip()
    smtp_from = os.getenv("SMTP_FROM", "").strip() or smtp_user
    resend_api_key = os.getenv("RESEND_API_KEY", "").strip()
    resend_from = os.getenv(
        "RESEND_FROM", "AWS Route 53 Clone <onboarding@resend.dev>"
    ).strip()
    brevo_api_key = os.getenv("BREVO_API_KEY", "").strip()
    brevo_from = os.getenv("BREVO_FROM", "").strip() or smtp_from
    return {
        "smtp_host": smtp_host,
        "smtp_port": smtp_port,
        "smtp_user": smtp_user,
        "smtp_password": smtp_password,
        "smtp_from": smtp_from,
        "resend_api_key": resend_api_key,
        "resend_from": resend_from,
        "brevo_api_key": brevo_api_key,
        "brevo_from": brevo_from,
    }
