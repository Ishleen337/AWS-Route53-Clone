import re
from typing import Any

from app.validators import normalize_domain_name, normalize_record_name

SUPPORTED_IMPORT_TYPES = {"A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA", "SOA"}


def _strip_comments_preserve_quotes(line: str) -> str:
    in_quotes = False
    escaped = False
    result = []
    for ch in line:
        if escaped:
            result.append(ch)
            escaped = False
            continue
        if ch == "\\":
            result.append(ch)
            escaped = True
            continue
        if ch == '"':
            in_quotes = not in_quotes
            result.append(ch)
            continue
        if ch == ";" and not in_quotes:
            break
        result.append(ch)
    return "".join(result).rstrip()


def _collapse_parentheses(raw: str) -> list[str]:
    """Strip comments and collapse multi-line parenthesized BIND blocks into single logical lines."""
    logical_lines: list[str] = []
    buffer = ""
    paren_depth = 0
    for raw_line in raw.splitlines():
        cleaned = _strip_comments_preserve_quotes(raw_line)
        if not cleaned.strip():
            continue
        in_quotes = False
        escaped = False
        for ch in cleaned:
            if escaped:
                escaped = False
                continue
            if ch == "\\":
                escaped = True
                continue
            if ch == '"':
                in_quotes = not in_quotes
            elif not in_quotes:
                if ch == "(":
                    paren_depth += 1
                elif ch == ")" and paren_depth > 0:
                    paren_depth -= 1
        line_no_parens = cleaned.replace("(", " ").replace(")", " ")
        buffer = f"{buffer} {line_no_parens}".strip() if buffer else line_no_parens
        if paren_depth == 0 and buffer.strip():
            logical_lines.append(buffer)
            buffer = ""
    if buffer.strip():
        logical_lines.append(buffer)
    return logical_lines


def _tokenize_rr(line: str) -> list[str]:
    """Tokenize a BIND resource record line preserving quoted strings."""
    tokens: list[str] = []
    current = []
    in_quotes = False
    escaped = False
    for ch in line:
        if escaped:
            current.append(ch)
            escaped = False
            continue
        if ch == "\\":
            current.append(ch)
            escaped = True
            continue
        if ch == '"':
            in_quotes = not in_quotes
            current.append(ch)
            continue
        if ch.isspace() and not in_quotes:
            if current:
                tokens.append("".join(current))
                current = []
        else:
            current.append(ch)
    if current:
        tokens.append("".join(current))
    return tokens


def _parse_ttl_token(token: str) -> int | None:
    if token.isdigit():
        return int(token)
    m = re.match(r"^(\d+)([smhdwSMHDW])$", token)
    if not m:
        return None
    val = int(m.group(1))
    mult = {"s": 1, "m": 60, "h": 3600, "d": 86400, "w": 604800}[m.group(2).lower()]
    return val * mult


def parse_bind_zone_file(content: str, zone_name: str) -> tuple[list[dict[str, Any]], list[str]]:
    zone = normalize_domain_name(zone_name)
    origin = zone
    default_ttl = 300
    last_owner = zone
    warnings: list[str] = []
    grouped: dict[tuple[str, str], dict[str, Any]] = {}

    logical_lines = _collapse_parentheses(content)
    for line_idx, line in enumerate(logical_lines, start=1):
        stripped = line.strip()
        if not stripped:
            continue

        upper = stripped.upper()
        if upper.startswith("$TTL"):
            parts = stripped.split()
            if len(parts) >= 2:
                parsed_ttl = _parse_ttl_token(parts[1])
                if parsed_ttl is not None:
                    default_ttl = parsed_ttl
            continue

        if upper.startswith("$ORIGIN"):
            parts = stripped.split()
            if len(parts) >= 2:
                origin_val = normalize_domain_name(parts[1])
                if origin_val:
                    origin = origin_val
            continue

        if stripped.startswith("$"):
            warnings.append(f"Line {line_idx}: Ignored unsupported directive '{stripped.split()[0]}'.")
            continue

        starts_with_whitespace = line[0].isspace()
        tokens = _tokenize_rr(stripped)
        if not tokens:
            continue

        idx = 0
        if starts_with_whitespace:
            owner_raw = last_owner
        else:
            owner_raw = tokens[0]
            idx = 1

        if owner_raw == "@":
            resolved_name = origin
        elif owner_raw.endswith("."):
            resolved_name = normalize_domain_name(owner_raw)
        else:
            resolved_name = normalize_record_name(owner_raw, origin)
        last_owner = resolved_name

        ttl = default_ttl
        # Parse optional TTL and CLASS (IN, CH, HS) in any order before record type
        while idx < len(tokens):
            tok_upper = tokens[idx].upper()
            maybe_ttl = _parse_ttl_token(tokens[idx])
            if maybe_ttl is not None:
                ttl = maybe_ttl
                idx += 1
            elif tok_upper in ("IN", "CH", "HS"):
                idx += 1
            else:
                break

        if idx >= len(tokens):
            warnings.append(f"Line {line_idx}: Missing record type.")
            continue

        rtype = tokens[idx].upper()
        idx += 1
        if rtype not in SUPPORTED_IMPORT_TYPES:
            warnings.append(f"Line {line_idx}: Unsupported record type '{rtype}', skipped.")
            continue

        if idx >= len(tokens):
            warnings.append(f"Line {line_idx}: Missing value for {rtype} record.")
            continue

        rdata_tokens = tokens[idx:]
        if rtype in ("CNAME", "NS", "PTR"):
            target = rdata_tokens[0]
            if target == "@":
                value = origin
            elif target.endswith("."):
                value = normalize_domain_name(target)
            else:
                value = normalize_record_name(target, origin)
        elif rtype == "MX" and len(rdata_tokens) >= 2:
            pref = rdata_tokens[0]
            host = rdata_tokens[1]
            host_norm = origin if host == "@" else (
                normalize_domain_name(host) if host.endswith(".") else normalize_record_name(host, origin)
            )
            value = f"{pref} {host_norm}"
        elif rtype == "SRV" and len(rdata_tokens) >= 4:
            target = rdata_tokens[3]
            target_norm = origin if target == "@" else (
                normalize_domain_name(target) if target.endswith(".") else normalize_record_name(target, origin)
            )
            value = f"{rdata_tokens[0]} {rdata_tokens[1]} {rdata_tokens[2]} {target_norm}"
        elif rtype == "TXT":
            joined = " ".join(rdata_tokens)
            if not (joined.startswith('"') and joined.endswith('"')):
                value = f'"{joined}"'
            else:
                value = joined
        else:
            value = " ".join(rdata_tokens)

        key = (resolved_name, rtype)
        if key not in grouped:
            grouped[key] = {
                "name": resolved_name,
                "record_type": rtype,
                "ttl": ttl,
                "values": [value],
            }
        else:
            if value not in grouped[key]["values"]:
                grouped[key]["values"].append(value)

    return list(grouped.values()), warnings


def export_zone_as_bind(zone: dict[str, Any], records: list[dict[str, Any]]) -> str:
    zone_name = zone["name"].rstrip(".")
    lines = [
        f"; AWS Route 53 Hosted Zone Export",
        f"; Hosted Zone ID: {zone['id']}",
        f"; Domain Name: {zone_name}",
        f"; Type: {zone['zone_type'].capitalize()} hosted zone",
        f"$ORIGIN {zone_name}.",
        "$TTL 300",
        "",
    ]
    for rec in records:
        rec_name = rec["name"].rstrip(".")
        owner = "@" if rec_name == zone_name else (
            rec_name[: -(len(zone_name) + 1)] if rec_name.endswith(f".{zone_name}") else f"{rec_name}."
        )
        rtype = rec["record_type"]
        ttl = rec["ttl"]
        vals = rec["values"] if not rec.get("is_alias") else [rec.get("alias_target", "")]
        for val in vals:
            formatted_val = val
            if rtype in ("CNAME", "NS", "PTR") and not val.endswith("."):
                formatted_val = f"{val}."
            elif rtype == "MX":
                parts = val.split(None, 1)
                if len(parts) == 2 and not parts[1].endswith("."):
                    formatted_val = f"{parts[0]} {parts[1]}."
            elif rtype == "SRV":
                parts = val.split()
                if len(parts) == 4 and not parts[3].endswith("."):
                    formatted_val = f"{parts[0]} {parts[1]} {parts[2]} {parts[3]}."
            lines.append(f"{owner:<28} {ttl:<8} IN  {rtype:<6} {formatted_val}")
    lines.append("")
    return "\n".join(lines)
