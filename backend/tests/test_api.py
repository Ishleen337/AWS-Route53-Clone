import os
import tempfile
import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_PATH"] = _tmp_db.name

from app.main import app  
from app.database import init_db  
from app.seed import seed_demo_data  


@pytest.fixture(scope="module")
def client():
    init_db(_tmp_db.name)
    seed_demo_data(_tmp_db.name)
    with TestClient(app) as c:
        yield c


def _auth_headers(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "password123", "role": "iam"},
    )
    assert res.status_code == 200
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_health(client: TestClient):
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["status"] == "ok"

    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_auth_lifecycle(client: TestClient):
    headers = _auth_headers(client)
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == "admin"

    out = client.post("/api/auth/logout", headers=headers)
    assert out.status_code == 200
    after = client.get("/api/auth/me", headers=headers)
    assert after.status_code == 401


def test_otp_send_and_verify(client: TestClient, monkeypatch):
    monkeypatch.setattr(
        "app.routers.auth_router.get_email_settings",
        lambda: {
            "smtp_host": "",
            "smtp_port": 587,
            "smtp_user": "",
            "smtp_password": "",
            "smtp_from": "",
            "resend_api_key": "",
            "resend_from": "",
        },
    )
    send_res = client.post(
        "/api/auth/send-otp",
        json={"email": "newuser@example.com", "account_name": "newuser"},
    )
    assert send_res.status_code == 200
    data = send_res.json()
    assert data["sent_via"] == "mock"
    otp_code = data["preview_code"]
    assert otp_code and len(otp_code) == 6

    bad = client.post(
        "/api/auth/verify-otp",
        json={"email": "newuser@example.com", "code": "000000"},
    )
    assert bad.status_code == 400

    good = client.post(
        "/api/auth/verify-otp",
        json={"email": "newuser@example.com", "code": otp_code},
    )
    assert good.status_code == 200
    assert good.json()["verified"] is True


def test_hosted_zone_and_records_crud_and_bind(client: TestClient):
    headers = _auth_headers(client)

    create_z = client.post(
        "/api/hosted-zones",
        headers=headers,
        json={
            "name": "test-route53.org",
            "description": "Integration test zone",
            "zone_type": "public",
            "tags": {"Team": "QA"},
        },
    )
    assert create_z.status_code == 201
    zone = create_z.json()
    zone_id = zone["id"]
    assert zone["record_count"] == 2  

    # Update hosted zone
    upd_z = client.patch(
        f"/api/hosted-zones/{zone_id}",
        headers=headers,
        json={"description": "Updated description"},
    )
    assert upd_z.status_code == 200
    assert upd_z.json()["description"] == "Updated description"

    records_to_create = [
        {"name": "", "record_type": "A", "ttl": 300, "values": ["203.0.113.10"]},
        {"name": "v6", "record_type": "AAAA", "ttl": 300, "values": ["2001:db8::1"]},
        {"name": "www", "record_type": "CNAME", "ttl": 300, "values": ["test-route53.org"]},
        {"name": "", "record_type": "TXT", "ttl": 300, "values": ["v=spf1 ~all"]},
        {"name": "", "record_type": "MX", "ttl": 3600, "values": ["10 mail.test-route53.org"]},
        {"name": "sub", "record_type": "NS", "ttl": 172800, "values": ["ns1.sub.test-route53.org"]},
        {"name": "10.113.0.203.in-addr.arpa", "record_type": "PTR", "ttl": 300, "values": ["test-route53.org"]},
        {"name": "_sip._tcp", "record_type": "SRV", "ttl": 300, "values": ["10 5 5060 sip.test-route53.org"]},
        {"name": "", "record_type": "CAA", "ttl": 3600, "values": ['0 issue "letsencrypt.org"']},
    ]
    created_ids = []
    for rec in records_to_create:
        r = client.post(f"/api/hosted-zones/{zone_id}/records", headers=headers, json=rec)
        assert r.status_code == 201, r.text
        created_ids.append(r.json()["id"])

    listed = client.get(
        f"/api/hosted-zones/{zone_id}/records?record_type=MX",
        headers=headers,
    )
    assert listed.status_code == 200
    assert listed.json()["total"] == 1

    bulk_ttl = client.post(
        f"/api/hosted-zones/{zone_id}/records/bulk-ttl",
        headers=headers,
        json={"ids": created_ids[:2], "ttl": 600},
    )
    assert bulk_ttl.status_code == 200
    assert bulk_ttl.json()["updated_count"] == 2

    bind_text = """
$ORIGIN test-route53.org.
$TTL 300
api     IN  A     203.0.113.55
blog    IN  CNAME www.test-route53.org.
"""
    imp = client.post(
        f"/api/hosted-zones/{zone_id}/records/import-bind",
        headers=headers,
        json={"zone_file_content": bind_text, "overwrite_existing": False, "dry_run": False},
    )
    assert imp.status_code == 200
    assert imp.json()["created_count"] == 2

    exp_json = client.get(f"/api/hosted-zones/{zone_id}/export?format=json", headers=headers)
    assert exp_json.status_code == 200
    assert len(exp_json.json()["records"]) >= 13

    exp_bind = client.get(f"/api/hosted-zones/{zone_id}/export?format=bind", headers=headers)
    assert exp_bind.status_code == 200
    assert "$ORIGIN test-route53.org." in exp_bind.text

    dash = client.get("/api/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["total_hosted_zones"] >= 4

    priv = client.post(
        "/api/hosted-zones",
        headers=headers,
        json={
            "name": "priv-test.corp",
            "description": "Private VPC zone",
            "zone_type": "private",
            "vpc_id": "vpc-11223344",
            "vpc_region": "us-east-1",
        },
    )
    assert priv.status_code == 201
    priv_id = priv.json()["id"]

    filtered_priv = client.get("/api/hosted-zones?zone_type=private&search=priv-test", headers=headers)
    assert filtered_priv.status_code == 200
    assert filtered_priv.json()["total"] == 1

    bad_cname = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=headers,
        json={"name": "", "record_type": "CNAME", "ttl": 300, "values": ["other.example.com"]},
    )
    assert bad_cname.status_code == 400

    upd_rec = client.patch(
        f"/api/hosted-zones/{zone_id}/records/{created_ids[0]}",
        headers=headers,
        json={"ttl": 900, "values": ["203.0.113.99"]},
    )
    assert upd_rec.status_code == 200
    assert upd_rec.json()["ttl"] == 900

    bulk_del = client.post(
        f"/api/hosted-zones/{zone_id}/records/bulk-delete",
        headers=headers,
        json={"ids": created_ids[:3]},
    )
    assert bulk_del.status_code == 200
    assert bulk_del.json()["deleted_count"] == 3

    bulk_exp = client.post(
        "/api/hosted-zones/bulk-export",
        headers=headers,
        json={"ids": [zone_id, priv_id]},
    )
    assert bulk_exp.status_code == 200
    assert len(bulk_exp.json()["hosted_zones"]) == 2

    bulk_del_z = client.post(
        "/api/hosted-zones/bulk-delete",
        headers=headers,
        json={"ids": [zone_id, priv_id]},
    )
    assert bulk_del_z.status_code == 200
    assert bulk_del_z.json()["deleted_count"] == 2
