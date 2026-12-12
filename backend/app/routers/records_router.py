import json
import math
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_user, utc_now_iso
from app.bind_parser import parse_bind_zone_file
from app.database import db_session
from app.routers.zones_router import _get_zone_or_404
from app.schemas import (
    BindImportParsedRecord,
    BindImportRequest,
    BindImportResponse,
    BulkRecordIdsRequest,
    BulkRecordTtlRequest,
    DnsRecordCreate,
    DnsRecordResponse,
    DnsRecordUpdate,
    PaginatedDnsRecordsResponse,
)
from app.seed import log_audit
from app.validators import normalize_record_name, validate_record_values

router = APIRouter(prefix="/api/hosted-zones/{zone_id}/records", tags=["DNS Records"])

RECORD_SORT_COLUMNS = {
    "name": "name",
    "record_type": "record_type",
    "ttl": "ttl",
    "routing_policy": "routing_policy",
    "created_at": "created_at",
}


def _row_to_record_response(row) -> DnsRecordResponse:
    return DnsRecordResponse(
        id=row["id"],
        hosted_zone_id=row["hosted_zone_id"],
        name=row["name"],
        record_type=row["record_type"],
        ttl=row["ttl"],
        values=json.loads(row["values"]),
        routing_policy=row["routing_policy"],
        routing_config=json.loads(row["routing_config"]),
        is_alias=bool(row["is_alias"]),
        alias_target=row["alias_target"],
        evaluate_target_health=bool(row["evaluate_target_health"]),
        is_default=bool(row["is_default"]),
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def _get_record_or_404(conn, zone_id: str, record_id: str):
    row = conn.execute(
        "SELECT * FROM dns_records WHERE id = ? AND hosted_zone_id = ?",
        (record_id, zone_id),
    ).fetchone()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"DNS record '{record_id}' not found.",
        )
    return row


@router.get("", response_model=PaginatedDnsRecordsResponse)
def list_records(
    zone_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    search: str = Query(default=""),
    record_type: str = Query(default="all"),
    sort_by: str = Query(default="name"),
    sort_dir: str = Query(default="asc"),
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        _get_zone_or_404(conn, zone_id, current_user["id"])

        where_clauses = ["hosted_zone_id = ?"]
        params: list = [zone_id]

        if search.strip():
            like_term = f"%{search.strip().lower()}%"
            where_clauses.append(
                '(lower(name) LIKE ? OR lower("values") LIKE ? OR lower(alias_target) LIKE ?)'
            )
            params.extend([like_term, like_term, like_term])

        if record_type and record_type.upper() != "ALL":
            where_clauses.append("record_type = ?")
            params.append(record_type.upper())

        where_sql = " AND ".join(where_clauses)
        sort_col = RECORD_SORT_COLUMNS.get(sort_by, "name")
        order_dir = "DESC" if sort_dir.lower() == "desc" else "ASC"

        total = conn.execute(
            f"SELECT COUNT(*) FROM dns_records WHERE {where_sql}",
            params,
        ).fetchone()[0]

        total_pages = max(1, math.ceil(total / page_size))
        offset = (page - 1) * page_size
        rows = conn.execute(
            f"""
            SELECT * FROM dns_records
            WHERE {where_sql}
            ORDER BY is_default DESC, {sort_col} {order_dir}, record_type ASC
            LIMIT ? OFFSET ?
            """,
            [*params, page_size, offset],
        ).fetchall()

    return PaginatedDnsRecordsResponse(
        items=[_row_to_record_response(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=DnsRecordResponse, status_code=status.HTTP_201_CREATED)
def create_record(
    zone_id: str,
    payload: DnsRecordCreate,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        zone = _get_zone_or_404(conn, zone_id, current_user["id"])
        rec_name = normalize_record_name(payload.name, zone["name"])

        try:
            validated_values = validate_record_values(
                payload.record_type,
                payload.values,
                payload.is_alias,
                payload.alias_target,
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

        # Route 53 rule: CNAME cannot coexist at zone apex with NS/SOA
        if payload.record_type == "CNAME" and rec_name == zone["name"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CNAME records are not allowed at the zone apex (root domain). Use an Alias A record instead.",
            )

        dup = conn.execute(
            """
            SELECT id FROM dns_records
            WHERE hosted_zone_id = ? AND name = ? AND record_type = ? AND routing_policy = ?
            """,
            (zone_id, rec_name, payload.record_type, payload.routing_policy),
        ).fetchone()
        if dup and payload.routing_policy == "Simple":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A {payload.record_type} record for '{rec_name}' already exists. Edit the existing record to add multiple values.",
            )

        rec_id = str(uuid.uuid4())
        now = utc_now_iso()
        conn.execute(
            """
            INSERT INTO dns_records (
                id, hosted_zone_id, name, record_type, ttl, "values",
                routing_policy, routing_config, is_alias, alias_target,
                evaluate_target_health, is_default, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
            """,
            (
                rec_id,
                zone_id,
                rec_name,
                payload.record_type,
                payload.ttl,
                json.dumps(validated_values if not payload.is_alias else []),
                payload.routing_policy,
                json.dumps(payload.routing_config),
                1 if payload.is_alias else 0,
                payload.alias_target.strip() if payload.is_alias else "",
                1 if payload.evaluate_target_health else 0,
                now,
                now,
            ),
        )
        conn.execute("UPDATE hosted_zones SET updated_at = ? WHERE id = ?", (now, zone_id))
        log_audit(
            conn,
            current_user["id"],
            "CREATE",
            "DnsRecord",
            rec_id,
            f"Created {payload.record_type} record {rec_name} in {zone['name']}",
            now,
        )
        created = _get_record_or_404(conn, zone_id, rec_id)

    return _row_to_record_response(created)


@router.get("/{record_id}", response_model=DnsRecordResponse)
def get_record(
    zone_id: str,
    record_id: str,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        _get_zone_or_404(conn, zone_id, current_user["id"])
        row = _get_record_or_404(conn, zone_id, record_id)
    return _row_to_record_response(row)


@router.patch("/{record_id}", response_model=DnsRecordResponse)
def update_record(
    zone_id: str,
    record_id: str,
    payload: DnsRecordUpdate,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        zone = _get_zone_or_404(conn, zone_id, current_user["id"])
        existing = _get_record_or_404(conn, zone_id, record_id)

        new_name = (
            normalize_record_name(payload.name, zone["name"])
            if payload.name is not None
            else existing["name"]
        )
        new_type = payload.record_type if payload.record_type is not None else existing["record_type"]
        new_ttl = payload.ttl if payload.ttl is not None else existing["ttl"]
        new_is_alias = payload.is_alias if payload.is_alias is not None else bool(existing["is_alias"])
        new_alias_target = (
            payload.alias_target.strip()
            if payload.alias_target is not None
            else existing["alias_target"]
        )
        raw_values = payload.values if payload.values is not None else json.loads(existing["values"])
        new_policy = payload.routing_policy if payload.routing_policy is not None else existing["routing_policy"]
        new_routing_cfg = (
            json.dumps(payload.routing_config)
            if payload.routing_config is not None
            else existing["routing_config"]
        )
        new_eval_health = (
            payload.evaluate_target_health
            if payload.evaluate_target_health is not None
            else bool(existing["evaluate_target_health"])
        )

        if new_type == "CNAME" and new_name == zone["name"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CNAME records are not allowed at the zone apex.",
            )

        try:
            validated_values = validate_record_values(
                new_type, raw_values, new_is_alias, new_alias_target
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

        now = utc_now_iso()
        conn.execute(
            """
            UPDATE dns_records
            SET name = ?, record_type = ?, ttl = ?, "values" = ?,
                routing_policy = ?, routing_config = ?, is_alias = ?,
                alias_target = ?, evaluate_target_health = ?, updated_at = ?
            WHERE id = ? AND hosted_zone_id = ?
            """,
            (
                new_name,
                new_type,
                new_ttl,
                json.dumps(validated_values if not new_is_alias else []),
                new_policy,
                new_routing_cfg,
                1 if new_is_alias else 0,
                new_alias_target if new_is_alias else "",
                1 if new_eval_health else 0,
                now,
                record_id,
                zone_id,
            ),
        )
        conn.execute("UPDATE hosted_zones SET updated_at = ? WHERE id = ?", (now, zone_id))
        log_audit(
            conn,
            current_user["id"],
            "UPDATE",
            "DnsRecord",
            record_id,
            f"Updated {new_type} record {new_name} in {zone['name']}",
            now,
        )
        updated = _get_record_or_404(conn, zone_id, record_id)

    return _row_to_record_response(updated)


@router.delete("/{record_id}")
def delete_record(
    zone_id: str,
    record_id: str,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        zone = _get_zone_or_404(conn, zone_id, current_user["id"])
        existing = _get_record_or_404(conn, zone_id, record_id)
        if existing["is_default"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Default apex {existing['record_type']} record cannot be deleted directly. You can edit it or delete the hosted zone.",
            )
        conn.execute(
            "DELETE FROM dns_records WHERE id = ? AND hosted_zone_id = ?",
            (record_id, zone_id),
        )
        conn.execute(
            "UPDATE hosted_zones SET updated_at = ? WHERE id = ?",
            (utc_now_iso(), zone_id),
        )
        log_audit(
            conn,
            current_user["id"],
            "DELETE",
            "DnsRecord",
            record_id,
            f"Deleted {existing['record_type']} record {existing['name']} from {zone['name']}",
        )
    return {"message": f"Record '{existing['name']}' deleted.", "id": record_id}


@router.post("/bulk-delete")
def bulk_delete_records(
    zone_id: str,
    payload: BulkRecordIdsRequest,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        zone = _get_zone_or_404(conn, zone_id, current_user["id"])
        placeholders = ",".join("?" for _ in payload.ids)
        rows = conn.execute(
            f"SELECT id, is_default, record_type, name FROM dns_records WHERE hosted_zone_id = ? AND id IN ({placeholders})",
            [zone_id, *payload.ids],
        ).fetchall()
        deletable = [r for r in rows if not r["is_default"]]
        skipped_default = len(rows) - len(deletable)

        if not deletable:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No deletable records selected (default apex NS/SOA records cannot be deleted).",
            )

        del_ids = [r["id"] for r in deletable]
        del_placeholders = ",".join("?" for _ in del_ids)
        conn.execute(
            f"DELETE FROM dns_records WHERE hosted_zone_id = ? AND id IN ({del_placeholders})",
            [zone_id, *del_ids],
        )
        conn.execute(
            "UPDATE hosted_zones SET updated_at = ? WHERE id = ?",
            (utc_now_iso(), zone_id),
        )
        log_audit(
            conn,
            current_user["id"],
            "BULK_DELETE",
            "DnsRecord",
            ",".join(del_ids),
            f"Deleted {len(del_ids)} record(s) from {zone['name']}",
        )
    return {
        "deleted_count": len(del_ids),
        "skipped_default_count": skipped_default,
        "deleted_ids": del_ids,
    }


@router.post("/bulk-ttl")
def bulk_update_ttl(
    zone_id: str,
    payload: BulkRecordTtlRequest,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        zone = _get_zone_or_404(conn, zone_id, current_user["id"])
        placeholders = ",".join("?" for _ in payload.ids)
        now = utc_now_iso()
        cur = conn.execute(
            f"""
            UPDATE dns_records
            SET ttl = ?, updated_at = ?
            WHERE hosted_zone_id = ? AND id IN ({placeholders})
            """,
            [payload.ttl, now, zone_id, *payload.ids],
        )
        if cur.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No matching records found to update.",
            )
        conn.execute("UPDATE hosted_zones SET updated_at = ? WHERE id = ?", (now, zone_id))
        log_audit(
            conn,
            current_user["id"],
            "BULK_UPDATE_TTL",
            "DnsRecord",
            zone_id,
            f"Updated TTL to {payload.ttl}s for {cur.rowcount} record(s) in {zone['name']}",
            now,
        )
    return {"updated_count": cur.rowcount, "ttl": payload.ttl}


@router.post("/import-bind", response_model=BindImportResponse)
def import_bind_zone_file(
    zone_id: str,
    payload: BindImportRequest,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        zone = _get_zone_or_404(conn, zone_id, current_user["id"])
        parsed_records, warnings = parse_bind_zone_file(payload.zone_file_content, zone["name"])

        valid_records: list[BindImportParsedRecord] = []
        for idx, rec in enumerate(parsed_records, start=1):
            try:
                vals = validate_record_values(rec["record_type"], rec["values"])
                valid_records.append(
                    BindImportParsedRecord(
                        name=rec["name"],
                        record_type=rec["record_type"],
                        ttl=rec["ttl"],
                        values=vals,
                    )
                )
            except ValueError as exc:
                warnings.append(f"Record #{idx} ({rec['name']} {rec['record_type']}): {exc}")

        if payload.dry_run:
            return BindImportResponse(
                parsed_count=len(valid_records),
                created_count=0,
                updated_count=0,
                skipped_count=0,
                warnings=warnings,
                records=valid_records,
            )

        created_count = 0
        updated_count = 0
        skipped_count = 0
        now = utc_now_iso()

        for rec in valid_records:
            # Skip overwriting default apex NS/SOA unless overwrite_existing is set
            existing = conn.execute(
                """
                SELECT id, is_default FROM dns_records
                WHERE hosted_zone_id = ? AND name = ? AND record_type = ?
                """,
                (zone_id, rec.name, rec.record_type),
            ).fetchone()

            if existing:
                if payload.overwrite_existing and not existing["is_default"]:
                    conn.execute(
                        """
                        UPDATE dns_records SET ttl = ?, "values" = ?, updated_at = ?
                        WHERE id = ?
                        """,
                        (rec.ttl, json.dumps(rec.values), now, existing["id"]),
                    )
                    updated_count += 1
                else:
                    skipped_count += 1
            else:
                conn.execute(
                    """
                    INSERT INTO dns_records (
                        id, hosted_zone_id, name, record_type, ttl, "values",
                        routing_policy, routing_config, is_alias, alias_target,
                        evaluate_target_health, is_default, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, 'Simple', '{}', 0, '', 0, 0, ?, ?)
                    """,
                    (
                        str(uuid.uuid4()),
                        zone_id,
                        rec.name,
                        rec.record_type,
                        rec.ttl,
                        json.dumps(rec.values),
                        now,
                        now,
                    ),
                )
                created_count += 1

        conn.execute("UPDATE hosted_zones SET updated_at = ? WHERE id = ?", (now, zone_id))
        log_audit(
            conn,
            current_user["id"],
            "IMPORT_BIND",
            "HostedZone",
            zone_id,
            f"Imported BIND zone file into {zone['name']} ({created_count} created, {updated_count} updated, {skipped_count} skipped)",
            now,
        )

    return BindImportResponse(
        parsed_count=len(valid_records),
        created_count=created_count,
        updated_count=updated_count,
        skipped_count=skipped_count,
        warnings=warnings,
        records=valid_records,
    )
