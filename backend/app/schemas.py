from typing import Any, Literal
from pydantic import BaseModel, Field

RecordType = Literal[
    "A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA", "SOA"
]
ZoneType = Literal["public", "private"]
RoutingPolicy = Literal[
    "Simple", "Weighted", "Latency", "Failover", "Geolocation", "Multivalue answer"
]


# --- Auth ---
class LoginRequest(BaseModel):
    account_id: str = Field(default="1234-5678-9012")
    username: str = Field(..., min_length=1, max_length=128)
    password: str = Field(..., min_length=1, max_length=256)
    role: Literal["root", "iam"] = "iam"


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=64)
    email: str = Field(..., min_length=3, max_length=128)
    password: str = Field(..., min_length=4, max_length=256)
    role: Literal["root", "iam"] = "iam"


class UserResponse(BaseModel):
    id: str
    account_id: str
    username: str
    email: str
    role: Literal["root", "iam"]
    created_at: str


class AuthResponse(BaseModel):
    token: str
    expires_at: str
    user: UserResponse


class SendOtpRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=128)
    account_name: str = Field(default="", max_length=128)


class SendOtpResponse(BaseModel):
    message: str
    sent_via: Literal["smtp", "resend", "mock"]
    preview_code: str | None = None


class VerifyOtpRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=128)
    code: str = Field(..., min_length=4, max_length=12)


class VerifyOtpResponse(BaseModel):
    verified: bool
    message: str


# --- Hosted Zones ---
class HostedZoneCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=253)
    description: str = Field(default="", max_length=256)
    zone_type: ZoneType = "public"
    vpc_id: str = Field(default="", max_length=64)
    vpc_region: str = Field(default="", max_length=32)
    tags: dict[str, str] = Field(default_factory=dict)


class HostedZoneUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=253)
    description: str | None = Field(default=None, max_length=256)
    zone_type: ZoneType | None = None
    vpc_id: str | None = Field(default=None, max_length=64)
    vpc_region: str | None = Field(default=None, max_length=32)
    tags: dict[str, str] | None = None


class HostedZoneResponse(BaseModel):
    id: str
    name: str
    description: str
    zone_type: ZoneType
    vpc_id: str
    vpc_region: str
    caller_reference: str
    name_servers: list[str]
    tags: dict[str, str]
    record_count: int
    created_at: str
    updated_at: str


class PaginatedHostedZonesResponse(BaseModel):
    items: list[HostedZoneResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkZoneIdsRequest(BaseModel):
    ids: list[str] = Field(..., min_length=1)


# --- DNS Records ---
class DnsRecordCreate(BaseModel):
    name: str = Field(default="", max_length=253)
    record_type: RecordType
    ttl: int = Field(default=300, ge=0, le=2147483647)
    values: list[str] = Field(default_factory=list)
    routing_policy: RoutingPolicy = "Simple"
    routing_config: dict[str, Any] = Field(default_factory=dict)
    is_alias: bool = False
    alias_target: str = Field(default="", max_length=253)
    evaluate_target_health: bool = False


class DnsRecordUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=253)
    record_type: RecordType | None = None
    ttl: int | None = Field(default=None, ge=0, le=2147483647)
    values: list[str] | None = None
    routing_policy: RoutingPolicy | None = None
    routing_config: dict[str, Any] | None = None
    is_alias: bool | None = None
    alias_target: str | None = Field(default=None, max_length=253)
    evaluate_target_health: bool | None = None


class DnsRecordResponse(BaseModel):
    id: str
    hosted_zone_id: str
    name: str
    record_type: RecordType
    ttl: int
    values: list[str]
    routing_policy: str
    routing_config: dict[str, Any]
    is_alias: bool
    alias_target: str
    evaluate_target_health: bool
    is_default: bool
    created_at: str
    updated_at: str


class PaginatedDnsRecordsResponse(BaseModel):
    items: list[DnsRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkRecordIdsRequest(BaseModel):
    ids: list[str] = Field(..., min_length=1)


class BulkRecordTtlRequest(BaseModel):
    ids: list[str] = Field(..., min_length=1)
    ttl: int = Field(..., ge=0, le=2147483647)


class BindImportRequest(BaseModel):
    zone_file_content: str = Field(..., min_length=1)
    overwrite_existing: bool = False
    dry_run: bool = False


class BindImportParsedRecord(BaseModel):
    name: str
    record_type: RecordType
    ttl: int
    values: list[str]


class BindImportResponse(BaseModel):
    parsed_count: int
    created_count: int
    updated_count: int
    skipped_count: int
    warnings: list[str]
    records: list[BindImportParsedRecord]


# --- Dashboard & Audit ---
class AuditLogResponse(BaseModel):
    id: str
    action: str
    resource_type: str
    resource_id: str
    summary: str
    created_at: str


class DashboardSummaryResponse(BaseModel):
    total_hosted_zones: int
    public_hosted_zones: int
    private_hosted_zones: int
    total_records: int
    records_by_type: dict[str, int]
    recent_activity: list[AuditLogResponse]
