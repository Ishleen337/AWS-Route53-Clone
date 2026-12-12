import json
import uuid

from app.auth import hash_password, utc_now_iso
from app.database import db_session
from app.validators import generate_aws_nameservers, generate_hosted_zone_id


def create_default_zone_records(
    conn,
    hosted_zone_id: str,
    zone_name: str,
    name_servers: list[str],
    now: str,
) -> None:
    ns_id = str(uuid.uuid4())
    soa_id = str(uuid.uuid4())
    soa_value = f"{name_servers[0]}. awsdns-hostmaster.amazon.com. 1 7200 900 1209600 86400"

    conn.execute(
        """
        INSERT INTO dns_records (
            id, hosted_zone_id, name, record_type, ttl, "values",
            routing_policy, routing_config, is_alias, alias_target,
            evaluate_target_health, is_default, created_at, updated_at
        ) VALUES (?, ?, ?, 'NS', 172800, ?, 'Simple', '{}', 0, '', 0, 1, ?, ?)
        """,
        (ns_id, hosted_zone_id, zone_name, json.dumps(name_servers), now, now),
    )
    conn.execute(
        """
        INSERT INTO dns_records (
            id, hosted_zone_id, name, record_type, ttl, "values",
            routing_policy, routing_config, is_alias, alias_target,
            evaluate_target_health, is_default, created_at, updated_at
        ) VALUES (?, ?, ?, 'SOA', 900, ?, 'Simple', '{}', 0, '', 0, 1, ?, ?)
        """,
        (soa_id, hosted_zone_id, zone_name, json.dumps([soa_value]), now, now),
    )


def log_audit(
    conn,
    user_id: str,
    action: str,
    resource_type: str,
    resource_id: str,
    summary: str,
    created_at: str | None = None,
) -> None:
    conn.execute(
        """
        INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, summary, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            str(uuid.uuid4()),
            user_id,
            action,
            resource_type,
            resource_id,
            summary,
            created_at or utc_now_iso(),
        ),
    )


def seed_demo_data(db_path: str | None = None) -> None:
    with db_session(db_path) as conn:
        user_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        if user_count > 0:
            return

        now = utc_now_iso()
        iam_user_id = str(uuid.uuid4())
        root_user_id = str(uuid.uuid4())
        demo_pw_hash = hash_password("password123")

        conn.execute(
            """
            INSERT INTO users (id, account_id, username, email, password_hash, role, created_at)
            VALUES (?, '1234-5678-9012', 'admin', 'admin@acme-cloud.io', ?, 'iam', ?)
            """,
            (iam_user_id, demo_pw_hash, now),
        )
        conn.execute(
            """
            INSERT INTO users (id, account_id, username, email, password_hash, role, created_at)
            VALUES (?, '1234-5678-9012', 'root@acme-cloud.io', 'root@acme-cloud.io', ?, 'root', ?)
            """,
            (root_user_id, demo_pw_hash, now),
        )

        # Seed 3 realistic hosted zones for admin user
        zones_spec = [
            {
                "name": "acme-cloud.io",
                "description": "Primary production domain for Acme Cloud services",
                "zone_type": "public",
                "vpc_id": "",
                "vpc_region": "",
                "tags": {"Environment": "Production", "Owner": "PlatformTeam"},
                "records": [
                    ("acme-cloud.io", "A", 300, ["54.239.28.85", "54.239.29.10"], "Simple", False, ""),
                    ("acme-cloud.io", "AAAA", 300, ["2600:9000:2100:1a00::1"], "Simple", False, ""),
                    ("www.acme-cloud.io", "CNAME", 300, ["acme-cloud.io"], "Simple", False, ""),
                    ("api.acme-cloud.io", "A", 60, ["3.218.144.22"], "Weighted", False, ""),
                    ("acme-cloud.io", "MX", 3600, ["10 alt1.aspmx.l.google.com", "20 alt2.aspmx.l.google.com"], "Simple", False, ""),
                    ("acme-cloud.io", "TXT", 300, ['"v=spf1 include:_spf.google.com ~all"', '"google-site-verification=demo12345"'], "Simple", False, ""),
                    ("_sip._tcp.acme-cloud.io", "SRV", 300, ["10 5 5060 sip.acme-cloud.io"], "Simple", False, ""),
                    ("acme-cloud.io", "CAA", 3600, ['0 issue "amazon.com"', '0 issuewild "letsencrypt.org"'], "Simple", False, ""),
                    ("cdn.acme-cloud.io", "A", 300, [], "Simple", True, "d111111abcdef8.cloudfront.net"),
                ],
            },
            {
                "name": "internal.acme.corp",
                "description": "Private VPC internal service discovery zone",
                "zone_type": "private",
                "vpc_id": "vpc-0a1b2c3d4e5f67890",
                "vpc_region": "us-east-1",
                "tags": {"Environment": "Internal", "Network": "CoreVPC"},
                "records": [
                    ("db.internal.acme.corp", "A", 60, ["10.0.14.25"], "Simple", False, ""),
                    ("redis.internal.acme.corp", "A", 60, ["10.0.14.40"], "Simple", False, ""),
                    ("25.14.0.10.in-addr.arpa", "PTR", 300, ["db.internal.acme.corp"], "Simple", False, ""),
                ],
            },
            {
                "name": "dev-sandbox.net",
                "description": "Staging and QA environment DNS records",
                "zone_type": "public",
                "vpc_id": "",
                "vpc_region": "",
                "tags": {"Environment": "Staging"},
                "records": [
                    ("dev-sandbox.net", "A", 300, ["192.0.2.44"], "Simple", False, ""),
                    ("app.dev-sandbox.net", "CNAME", 300, ["dev-sandbox.net"], "Simple", False, ""),
                    ("_dmarc.dev-sandbox.net", "TXT", 3600, ['"v=DMARC1; p=none; rua=mailto:dmarc@dev-sandbox.net"'], "Simple", False, ""),
                ],
            },
        ]

        for z in zones_spec:
            zone_id = generate_hosted_zone_id()
            ns = generate_aws_nameservers()
            conn.execute(
                """
                INSERT INTO hosted_zones (
                    id, user_id, name, description, zone_type, vpc_id, vpc_region,
                    caller_reference, name_servers, tags, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    zone_id,
                    iam_user_id,
                    z["name"],
                    z["description"],
                    z["zone_type"],
                    z["vpc_id"],
                    z["vpc_region"],
                    str(uuid.uuid4()),
                    json.dumps(ns),
                    json.dumps(z["tags"]),
                    now,
                    now,
                ),
            )
            create_default_zone_records(conn, zone_id, z["name"], ns, now)
            for rname, rtype, rttl, rvals, rpolicy, is_alias, alias_target in z["records"]:
                conn.execute(
                    """
                    INSERT INTO dns_records (
                        id, hosted_zone_id, name, record_type, ttl, "values",
                        routing_policy, routing_config, is_alias, alias_target,
                        evaluate_target_health, is_default, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, '{}', ?, ?, 0, 0, ?, ?)
                    """,
                    (
                        str(uuid.uuid4()),
                        zone_id,
                        rname,
                        rtype,
                        rttl,
                        json.dumps(rvals),
                        rpolicy,
                        1 if is_alias else 0,
                        alias_target,
                        now,
                        now,
                    ),
                )
            log_audit(
                conn,
                iam_user_id,
                "CREATE",
                "HostedZone",
                zone_id,
                f"Created {z['zone_type']} hosted zone {z['name']}",
                now,
            )
