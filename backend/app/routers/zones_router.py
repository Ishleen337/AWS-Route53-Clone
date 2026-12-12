import json
import math
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.auth import get_current_user, utc_now_iso
from app.bind_parser import export_zone_as_bind
from app.database import db_session
from app.schemas import (
    AuditLogResponse,
    BulkZoneIdsRequest,
    DashboardSummaryResponse,
    HostedZoneCreate,
    HostedZoneResponse,
    HostedZoneUpdate,
    PaginatedHostedZonesResponse,
)
from app.seed import create_default_zone_records, log_audit
from app.validators import (
    generate_aws_nameservers,
    generate_hosted_zone_id,
    validate_zone_domain,
)

router = APIRouter(prefix="/api", tags=["Hosted Zones"])

ZONE_SORT_COLUMNS = {
    "name": "hz.name",
    "zone_type": "hz.zone_type",
    "record_count": "record_count",
    "created_at": "hz.created_at",
    "id": "hz.id",
}


def _row_to_zone_response(row) -> HostedZoneResponse:
    return HostedZoneResponse(
        id=row["id"],
        name=row["name"],
        description=row["description"],
        zone_type=row["zone_type"],
        vpc_id=row["vpc_id"],
        vpc_region=row["vpc_region"],
        caller_reference=row["caller_reference"],
        name_servers=json.loads(row["name_servers"]),
        tags=json.loads(row["tags"]),
        record_count=row["record_count"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def _get_zone_or_404(conn, zone_id: str, user_id: str):
    row = conn.execute(
        """
        SELECT hz.*,
               (SELECT COUNT(*) FROM dns_records dr WHERE dr.hosted_zone_id = hz.id) AS record_count
        FROM hosted_zones hz
        WHERE hz.id = ? AND hz.user_id = ?
        """,
        (zone_id, user_id),
    ).fetchone()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Hosted zone '{zone_id}' not found.",
        )
    return row


@router.get("/dashboard", response_model=DashboardSummaryResponse)
def get_dashboard_summary(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        zones = conn.execute(
            "SELECT id, zone_type FROM hosted_zones WHERE user_id = ?",
            (current_user["id"],),
        ).fetchall()
        total_zones = len(zones)
        public_zones = sum(1 for z in zones if z["zone_type"] == "public")
        private_zones = sum(1 for z in zones if z["zone_type"] == "private")

        type_rows = conn.execute(
            """
            SELECT dr.record_type, COUNT(*) AS cnt
            FROM dns_records dr
            JOIN hosted_zones hz ON hz.id = dr.hosted_zone_id
            WHERE hz.user_id = ?
            GROUP BY dr.record_type
            """,
            (current_user["id"],),
        ).fetchall()
        records_by_type = {r["record_type"]: r["cnt"] for r in type_rows}
        total_records = sum(records_by_type.values())

        audit_rows = conn.execute(
            """
            SELECT id, action, resource_type, resource_id, summary, created_at
            FROM audit_logs
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT 12
            """,
            (current_user["id"],),
        ).fetchall()

    return DashboardSummaryResponse(
        total_hosted_zones=total_zones,
        public_hosted_zones=public_zones,
        private_hosted_zones=private_zones,
        total_records=total_records,
        records_by_type=records_by_type,
        recent_activity=[
            AuditLogResponse(
                id=a["id"],
                action=a["action"],
                resource_type=a["resource_type"],
                resource_id=a["resource_id"],
                summary=a["summary"],
                created_at=a["created_at"],
            )
            for a in audit_rows
        ],
    )


@router.get("/hosted-zones", response_model=PaginatedHostedZonesResponse)
def list_hosted_zones(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str = Query(default=""),
    zone_type: str = Query(default="all"),
    sort_by: str = Query(default="name"),
    sort_dir: str = Query(default="asc"),
    current_user: dict = Depends(get_current_user),
):
    where_clauses = ["hz.user_id = ?"]
    params: list = [current_user["id"]]

    if search.strip():
        like_term = f"%{search.strip().lower()}%"
        where_clauses.append(
            "(lower(hz.name) LIKE ? OR lower(hz.id) LIKE ? OR lower(hz.description) LIKE ?)"
        )
        params.extend([like_term, like_term, like_term])

    if zone_type in ("public", "private"):
        where_clauses.append("hz.zone_type = ?")
        params.append(zone_type)

    where_sql = " AND ".join(where_clauses)
    sort_col = ZONE_SORT_COLUMNS.get(sort_by, "hz.name")
    order_dir = "DESC" if sort_dir.lower() == "desc" else "ASC"

    with db_session() as conn:
        total = conn.execute(
            f"SELECT COUNT(*) FROM hosted_zones hz WHERE {where_sql}",
            params,
        ).fetchone()[0]

        total_pages = max(1, math.ceil(total / page_size))
        offset = (page - 1) * page_size
        rows = conn.execute(
            f"""
            SELECT hz.*,
                   (SELECT COUNT(*) FROM dns_records dr WHERE dr.hosted_zone_id = hz.id) AS record_count
            FROM hosted_zones hz
            WHERE {where_sql}
            ORDER BY {sort_col} {order_dir}
            LIMIT ? OFFSET ?
            """,
            [*params, page_size, offset],
        ).fetchall()

    return PaginatedHostedZonesResponse(
        items=[_row_to_zone_response(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/hosted-zones", response_model=HostedZoneResponse, status_code=status.HTTP_201_CREATED)
def create_hosted_zone(
    payload: HostedZoneCreate,
    current_user: dict = Depends(get_current_user),
):
    try:
        domain_name = validate_zone_domain(payload.name)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    if payload.zone_type == "private" and not payload.vpc_id.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="VPC ID is required for a Private hosted zone (e.g., vpc-0a1b2c3d4e5f67890).",
        )

    zone_id = generate_hosted_zone_id()
    name_servers = generate_aws_nameservers()
    caller_ref = str(uuid.uuid4())
    now = utc_now_iso()

    with db_session() as conn:
        dup = conn.execute(
            "SELECT id FROM hosted_zones WHERE user_id = ? AND name = ? AND zone_type = ?",
            (current_user["id"], domain_name, payload.zone_type),
        ).fetchone()
        if dup:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A {payload.zone_type} hosted zone for '{domain_name}' already exists.",
            )

        conn.execute(
            """
            INSERT INTO hosted_zones (
                id, user_id, name, description, zone_type, vpc_id, vpc_region,
                caller_reference, name_servers, tags, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                zone_id,
                current_user["id"],
                domain_name,
                payload.description.strip(),
                payload.zone_type,
                payload.vpc_id.strip(),
                payload.vpc_region.strip() or ("us-east-1" if payload.zone_type == "private" else ""),
                caller_ref,
                json.dumps(name_servers),
                json.dumps(payload.tags),
                now,
                now,
            ),
        )
        create_default_zone_records(conn, zone_id, domain_name, name_servers, now)
        log_audit(
            conn,
            current_user["id"],
            "CREATE",
            "HostedZone",
            zone_id,
            f"Created {payload.zone_type} hosted zone {domain_name}",
            now,
        )
        row = _get_zone_or_404(conn, zone_id, current_user["id"])

    return _row_to_zone_response(row)


@router.get("/hosted-zones/{zone_id}", response_model=HostedZoneResponse)
def get_hosted_zone(zone_id: str, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        row = _get_zone_or_404(conn, zone_id, current_user["id"])
    return _row_to_zone_response(row)


@router.patch("/hosted-zones/{zone_id}", response_model=HostedZoneResponse)
def update_hosted_zone(
    zone_id: str,
    payload: HostedZoneUpdate,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        existing = _get_zone_or_404(conn, zone_id, current_user["id"])
        new_name = existing["name"]
        if payload.name is not None:
            try:
                new_name = validate_zone_domain(payload.name)
            except ValueError as exc:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

        new_type = payload.zone_type if payload.zone_type is not None else existing["zone_type"]
        new_desc = payload.description.strip() if payload.description is not None else existing["description"]
        new_vpc_id = payload.vpc_id.strip() if payload.vpc_id is not None else existing["vpc_id"]
        new_vpc_region = payload.vpc_region.strip() if payload.vpc_region is not None else existing["vpc_region"]
        new_tags = json.dumps(payload.tags) if payload.tags is not None else existing["tags"]

        if new_type == "private" and not new_vpc_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="VPC ID is required for a Private hosted zone.",
            )

        dup = conn.execute(
            "SELECT id FROM hosted_zones WHERE user_id = ? AND name = ? AND zone_type = ? AND id != ?",
            (current_user["id"], new_name, new_type, zone_id),
        ).fetchone()
        if dup:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Another {new_type} hosted zone for '{new_name}' already exists.",
            )

        now = utc_now_iso()
        conn.execute(
            """
            UPDATE hosted_zones
            SET name = ?, description = ?, zone_type = ?, vpc_id = ?, vpc_region = ?, tags = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                new_name,
                new_desc,
                new_type,
                new_vpc_id if new_type == "private" else "",
                new_vpc_region if new_type == "private" else "",
                new_tags,
                now,
                zone_id,
                current_user["id"],
            ),
        )
        log_audit(
            conn,
            current_user["id"],
            "UPDATE",
            "HostedZone",
            zone_id,
            f"Updated hosted zone {new_name}",
            now,
        )
        updated = _get_zone_or_404(conn, zone_id, current_user["id"])

    return _row_to_zone_response(updated)


@router.delete("/hosted-zones/{zone_id}")
def delete_hosted_zone(zone_id: str, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        existing = _get_zone_or_404(conn, zone_id, current_user["id"])
        conn.execute(
            "DELETE FROM hosted_zones WHERE id = ? AND user_id = ?",
            (zone_id, current_user["id"]),
        )
        log_audit(
            conn,
            current_user["id"],
            "DELETE",
            "HostedZone",
            zone_id,
            f"Deleted hosted zone {existing['name']}",
        )
    return {"message": f"Hosted zone '{existing['name']}' deleted.", "id": zone_id}


@router.post("/hosted-zones/bulk-delete")
def bulk_delete_hosted_zones(
    payload: BulkZoneIdsRequest,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        placeholders = ",".join("?" for _ in payload.ids)
        rows = conn.execute(
            f"SELECT id, name FROM hosted_zones WHERE user_id = ? AND id IN ({placeholders})",
            [current_user["id"], *payload.ids],
        ).fetchall()
        if not rows:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No matching hosted zones found.")
        conn.execute(
            f"DELETE FROM hosted_zones WHERE user_id = ? AND id IN ({placeholders})",
            [current_user["id"], *payload.ids],
        )
        log_audit(
            conn,
            current_user["id"],
            "BULK_DELETE",
            "HostedZone",
            ",".join(r["id"] for r in rows),
            f"Deleted {len(rows)} hosted zone(s)",
        )
    return {"deleted_count": len(rows), "deleted_ids": [r["id"] for r in rows]}


@router.post("/hosted-zones/bulk-export")
def bulk_export_hosted_zones(
    payload: BulkZoneIdsRequest,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        placeholders = ",".join("?" for _ in payload.ids)
        zones = conn.execute(
            f"SELECT * FROM hosted_zones WHERE user_id = ? AND id IN ({placeholders}) ORDER BY name ASC",
            [current_user["id"], *payload.ids],
        ).fetchall()
        if not zones:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No matching hosted zones found.")
        exported = []
        for z in zones:
            recs = conn.execute(
                "SELECT * FROM dns_records WHERE hosted_zone_id = ? ORDER BY is_default DESC, name ASC, record_type ASC",
                (z["id"],),
            ).fetchall()
            exported.append(
                {
                    "id": z["id"],
                    "name": z["name"],
                    "description": z["description"],
                    "zone_type": z["zone_type"],
                    "vpc_id": z["vpc_id"],
                    "vpc_region": z["vpc_region"],
                    "name_servers": json.loads(z["name_servers"]),
                    "tags": json.loads(z["tags"]),
                    "records": [
                        {
                            "name": r["name"],
                            "record_type": r["record_type"],
                            "ttl": r["ttl"],
                            "values": json.loads(r["values"]),
                            "routing_policy": r["routing_policy"],
                            "is_alias": bool(r["is_alias"]),
                            "alias_target": r["alias_target"],
                        }
                        for r in recs
                    ],
                }
            )
    return {"hosted_zones": exported}


@router.get("/hosted-zones/{zone_id}/export")
def export_hosted_zone(
    zone_id: str,
    format: str = Query(default="json", pattern="^(json|bind)$"),
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        z = _get_zone_or_404(conn, zone_id, current_user["id"])
        recs = conn.execute(
            "SELECT * FROM dns_records WHERE hosted_zone_id = ? ORDER BY is_default DESC, name ASC, record_type ASC",
            (zone_id,),
        ).fetchall()

    zone_dict = {
        "id": z["id"],
        "name": z["name"],
        "description": z["description"],
        "zone_type": z["zone_type"],
        "vpc_id": z["vpc_id"],
        "vpc_region": z["vpc_region"],
        "name_servers": json.loads(z["name_servers"]),
        "tags": json.loads(z["tags"]),
        "created_at": z["created_at"],
    }
    records_list = [
        {
            "id": r["id"],
            "name": r["name"],
            "record_type": r["record_type"],
            "ttl": r["ttl"],
            "values": json.loads(r["values"]),
            "routing_policy": r["routing_policy"],
            "is_alias": bool(r["is_alias"]),
            "alias_target": r["alias_target"],
            "is_default": bool(r["is_default"]),
        }
        for r in recs
    ]

    if format == "bind":
        bind_text = export_zone_as_bind(zone_dict, records_list)
        return Response(
            content=bind_text,
            media_type="text/plain",
            headers={
                "Content-Disposition": f'attachment; filename="{z["name"]}.zone"'
            },
        )

    return {
        "hosted_zone": zone_dict,
        "records": records_list,
    }
