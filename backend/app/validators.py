import ipaddress
import re
import secrets

DOMAIN_LABEL_RE = re.compile(r"^(?:\*|[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?)$")
HOSTNAME_RE = re.compile(
    r"^(?:\*\.)?(?:[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?\.)+[a-zA-Z0-9-]{2,63}\.?$"
)
MX_RE = re.compile(r"^\d+\s+[^\s]+$")
SRV_RE = re.compile(r"^\d+\s+\d+\s+\d+\s+[^\s]+$")
CAA_RE = re.compile(r"^\d+\s+(issue|issuewild|iodef)\s+.+$", re.IGNORECASE)


def normalize_domain_name(name: str) -> str:
    cleaned = name.strip().lower().rstrip(".")
    return cleaned


def validate_zone_domain(name: str) -> str:
    cleaned = normalize_domain_name(name)
    if not cleaned or len(cleaned) > 253 or "." not in cleaned:
        raise ValueError("Enter a valid domain name (for example, example.com).")
    labels = cleaned.split(".")
    for label in labels:
        if not label or len(label) > 63 or not re.match(r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$", label):
            raise ValueError(f"Invalid domain label '{label}' in '{cleaned}'.")
    return cleaned


def normalize_record_name(raw_name: str, zone_name: str) -> str:
    cleaned = raw_name.strip().lower().rstrip(".")
    zone = normalize_domain_name(zone_name)
    if cleaned in ("", "@"):
        return zone
    if cleaned == zone or cleaned.endswith(f".{zone}"):
        return cleaned
    return f"{cleaned}.{zone}"


def generate_hosted_zone_id() -> str:
    alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    suffix = "".join(secrets.choice(alphabet) for _ in range(19))
    return f"Z0{suffix}"


def generate_aws_nameservers() -> list[str]:
    tlds = ["com", "net", "org", "co.uk"]
    servers = []
    for idx, tld in enumerate(tlds):
        num = secrets.randbelow(2000) + 100
        sub = f"{(idx * 17 + secrets.randbelow(60)):02d}"
        servers.append(f"ns-{num}.awsdns-{sub}.{tld}")
    return servers


def validate_record_values(
    record_type: str,
    values: list[str],
    is_alias: bool = False,
    alias_target: str = "",
) -> list[str]:
    if is_alias:
        if not alias_target.strip():
            raise ValueError("Alias target is required when Alias is enabled.")
        return [alias_target.strip()]

    cleaned = [v.strip() for v in values if v.strip()]
    if not cleaned:
        raise ValueError("At least one record value is required.")

    for val in cleaned:
        if record_type == "A":
            try:
                ip = ipaddress.ip_address(val)
                if ip.version != 4:
                    raise ValueError
            except ValueError:
                raise ValueError(f"Invalid IPv4 address for A record: '{val}'")
        elif record_type == "AAAA":
            try:
                ip = ipaddress.ip_address(val)
                if ip.version != 6:
                    raise ValueError
            except ValueError:
                raise ValueError(f"Invalid IPv6 address for AAAA record: '{val}'")
        elif record_type in ("CNAME", "NS", "PTR"):
            target = val.rstrip(".")
            if not target or "." not in target or " " in target:
                raise ValueError(f"Invalid hostname for {record_type} record: '{val}'")
        elif record_type == "MX":
            if not MX_RE.match(val):
                raise ValueError(
                    f"Invalid MX record value '{val}'. Expected format: '<priority> <mail-server>' (e.g., '10 mail.example.com')."
                )
        elif record_type == "SRV":
            if not SRV_RE.match(val):
                raise ValueError(
                    f"Invalid SRV record value '{val}'. Expected format: '<priority> <weight> <port> <target>' (e.g., '10 5 443 sip.example.com')."
                )
        elif record_type == "CAA":
            if not CAA_RE.match(val):
                raise ValueError(
                    f"Invalid CAA record value '{val}'. Expected format: '<flag> <issue|issuewild|iodef> \"<value>\"' (e.g., '0 issue \"letsencrypt.org\"')."
                )
        elif record_type == "TXT":
            if len(val) > 4096:
                raise ValueError("TXT record value exceeds maximum length.")
        elif record_type == "SOA":
            parts = val.split()
            if len(parts) != 7:
                raise ValueError(
                    "Invalid SOA record value. Expected 7 space-separated fields."
                )

    if record_type == "TXT":
        normalized_txt: list[str] = []
        for val in cleaned:
            if not (val.startswith('"') and val.endswith('"')):
                normalized_txt.append(f'"{val}"')
            else:
                normalized_txt.append(val)
        return normalized_txt

    return cleaned
