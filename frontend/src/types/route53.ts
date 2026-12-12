export type RecordType =
  | "A"
  | "AAAA"
  | "CNAME"
  | "TXT"
  | "MX"
  | "NS"
  | "PTR"
  | "SRV"
  | "CAA"
  | "SOA";

export type ZoneType = "public" | "private";

export type RoutingPolicy =
  | "Simple"
  | "Weighted"
  | "Latency"
  | "Failover"
  | "Geolocation"
  | "Multivalue answer";

export interface User {
  id: string;
  account_id: string;
  username: string;
  email: string;
  role: "root" | "iam";
  created_at: string;
}

export interface AuthResponse {
  token: string;
  expires_at: string;
  user: User;
}

export interface HostedZone {
  id: string;
  name: string;
  description: string;
  zone_type: ZoneType;
  vpc_id: string;
  vpc_region: string;
  caller_reference: string;
  name_servers: string[];
  tags: Record<string, string>;
  record_count: number;
  created_at: string;
  updated_at: string;
}

export interface PaginatedHostedZones {
  items: HostedZone[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DnsRecord {
  id: string;
  hosted_zone_id: string;
  name: string;
  record_type: RecordType;
  ttl: number;
  values: string[];
  routing_policy: RoutingPolicy;
  routing_config: Record<string, unknown>;
  is_alias: boolean;
  alias_target: string;
  evaluate_target_health: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaginatedDnsRecords {
  items: DnsRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface BindImportParsedRecord {
  name: string;
  record_type: RecordType;
  ttl: number;
  values: string[];
}

export interface BindImportResponse {
  parsed_count: number;
  created_count: number;
  updated_count: number;
  skipped_count: number;
  warnings: string[];
  records: BindImportParsedRecord[];
}

export interface AuditLog {
  id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  summary: string;
  created_at: string;
}

export interface DashboardSummary {
  total_hosted_zones: number;
  public_hosted_zones: number;
  private_hosted_zones: number;
  total_records: number;
  records_by_type: Record<string, number>;
  recent_activity: AuditLog[];
}
