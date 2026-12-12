import type {
  AuthResponse,
  BindImportResponse,
  DashboardSummary,
  DnsRecord,
  HostedZone,
  PaginatedDnsRecords,
  PaginatedHostedZones,
  RecordType,
  RoutingPolicy,
  User,
  ZoneType,
} from "@/types/route53";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export const TOKEN_STORAGE_KEY = "route53_clone_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string | null
): Promise<T> {
  const token = tokenOverride !== undefined ? tokenOverride : getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed with status ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") {
        detail = data.detail;
      } else if (Array.isArray(data?.detail)) {
        detail = data.detail.map((d: { msg?: string }) => d.msg || String(d)).join(", ");
      }
    } catch {
      // ignore non-json error bodies
    }
    throw new ApiError(detail, res.status);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}

export const api = {
  // Auth
  login: (payload: {
    account_id: string;
    username: string;
    password: string;
    role: "root" | "iam";
  }) =>
    apiFetch<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  register: (payload: {
    username: string;
    email: string;
    password: string;
    role: "root" | "iam";
  }) =>
    apiFetch<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  sendOtp: (payload: { email: string; account_name?: string }) =>
    apiFetch<{
      message: string;
      sent_via: "smtp" | "resend" | "brevo" | "mock";
      preview_code: string | null;
    }>("/api/auth/send-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  verifyOtp: (payload: { email: string; code: string }) =>
    apiFetch<{ verified: boolean; message: string }>("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () => apiFetch<{ message: string }>("/api/auth/logout", { method: "POST" }),

  me: () => apiFetch<User>("/api/auth/me"),

  // Dashboard
  getDashboard: () => apiFetch<DashboardSummary>("/api/dashboard"),

  // Hosted Zones
  listZones: (params: {
    page?: number;
    page_size?: number;
    search?: string;
    zone_type?: string;
    sort_by?: string;
    sort_dir?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.page_size) qs.set("page_size", String(params.page_size));
    if (params.search) qs.set("search", params.search);
    if (params.zone_type && params.zone_type !== "all") qs.set("zone_type", params.zone_type);
    if (params.sort_by) qs.set("sort_by", params.sort_by);
    if (params.sort_dir) qs.set("sort_dir", params.sort_dir);
    return apiFetch<PaginatedHostedZones>(`/api/hosted-zones?${qs.toString()}`);
  },

  getZone: (zoneId: string) => apiFetch<HostedZone>(`/api/hosted-zones/${zoneId}`),

  createZone: (payload: {
    name: string;
    description: string;
    zone_type: ZoneType;
    vpc_id?: string;
    vpc_region?: string;
    tags?: Record<string, string>;
  }) =>
    apiFetch<HostedZone>("/api/hosted-zones", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateZone: (
    zoneId: string,
    payload: {
      name?: string;
      description?: string;
      zone_type?: ZoneType;
      vpc_id?: string;
      vpc_region?: string;
      tags?: Record<string, string>;
    }
  ) =>
    apiFetch<HostedZone>(`/api/hosted-zones/${zoneId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteZone: (zoneId: string) =>
    apiFetch<{ message: string; id: string }>(`/api/hosted-zones/${zoneId}`, {
      method: "DELETE",
    }),

  bulkDeleteZones: (ids: string[]) =>
    apiFetch<{ deleted_count: number; deleted_ids: string[] }>(
      "/api/hosted-zones/bulk-delete",
      {
        method: "POST",
        body: JSON.stringify({ ids }),
      }
    ),

  bulkExportZones: (ids: string[]) =>
    apiFetch<{ hosted_zones: unknown[] }>("/api/hosted-zones/bulk-export", {
      method: "POST",
      body: JSON.stringify({ ids }),
    }),

  exportZoneJson: (zoneId: string) =>
    apiFetch<Record<string, unknown>>(`/api/hosted-zones/${zoneId}/export?format=json`),

  exportZoneBind: (zoneId: string) =>
    apiFetch<string>(`/api/hosted-zones/${zoneId}/export?format=bind`),

  // DNS Records
  listRecords: (
    zoneId: string,
    params: {
      page?: number;
      page_size?: number;
      search?: string;
      record_type?: string;
      sort_by?: string;
      sort_dir?: string;
    }
  ) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.page_size) qs.set("page_size", String(params.page_size));
    if (params.search) qs.set("search", params.search);
    if (params.record_type && params.record_type !== "all") {
      qs.set("record_type", params.record_type);
    }
    if (params.sort_by) qs.set("sort_by", params.sort_by);
    if (params.sort_dir) qs.set("sort_dir", params.sort_dir);
    return apiFetch<PaginatedDnsRecords>(
      `/api/hosted-zones/${zoneId}/records?${qs.toString()}`
    );
  },

  createRecord: (
    zoneId: string,
    payload: {
      name: string;
      record_type: RecordType;
      ttl: number;
      values: string[];
      routing_policy: RoutingPolicy;
      is_alias: boolean;
      alias_target: string;
      evaluate_target_health: boolean;
    }
  ) =>
    apiFetch<DnsRecord>(`/api/hosted-zones/${zoneId}/records`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateRecord: (
    zoneId: string,
    recordId: string,
    payload: {
      name?: string;
      record_type?: RecordType;
      ttl?: number;
      values?: string[];
      routing_policy?: RoutingPolicy;
      is_alias?: boolean;
      alias_target?: string;
      evaluate_target_health?: boolean;
    }
  ) =>
    apiFetch<DnsRecord>(`/api/hosted-zones/${zoneId}/records/${recordId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteRecord: (zoneId: string, recordId: string) =>
    apiFetch<{ message: string; id: string }>(
      `/api/hosted-zones/${zoneId}/records/${recordId}`,
      { method: "DELETE" }
    ),

  bulkDeleteRecords: (zoneId: string, ids: string[]) =>
    apiFetch<{ deleted_count: number; skipped_default_count: number; deleted_ids: string[] }>(
      `/api/hosted-zones/${zoneId}/records/bulk-delete`,
      {
        method: "POST",
        body: JSON.stringify({ ids }),
      }
    ),

  bulkUpdateTtl: (zoneId: string, ids: string[], ttl: number) =>
    apiFetch<{ updated_count: number; ttl: number }>(
      `/api/hosted-zones/${zoneId}/records/bulk-ttl`,
      {
        method: "POST",
        body: JSON.stringify({ ids, ttl }),
      }
    ),

  importBind: (
    zoneId: string,
    payload: {
      zone_file_content: string;
      overwrite_existing: boolean;
      dry_run: boolean;
    }
  ) =>
    apiFetch<BindImportResponse>(`/api/hosted-zones/${zoneId}/records/import-bind`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
