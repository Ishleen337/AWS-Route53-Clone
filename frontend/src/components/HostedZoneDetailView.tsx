"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Edit3,
  FileUp,
  Globe,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { hasOpenDialog, isTextEditableTarget } from "@/lib/keyboard";
import { useNotifications } from "@/context/NotificationContext";
import { Modal } from "@/components/Modal";
import { RecordFormModal } from "@/components/RecordFormModal";
import { BindImportModal } from "@/components/BindImportModal";
import { ZoneExportModal } from "@/components/ZoneExportModal";
import type { DnsRecord, HostedZone, RecordType } from "@/types/route53";

const RECORD_FILTER_TYPES: Array<"all" | RecordType> = [
  "all",
  "A",
  "AAAA",
  "CNAME",
  "TXT",
  "MX",
  "NS",
  "PTR",
  "SRV",
  "CAA",
  "SOA",
];

const TYPE_BADGE_COLORS: Record<string, string> = {
  A: "bg-[#0972d3]/15 text-[#0972d3]",
  AAAA: "bg-[#0972d3]/15 text-[#0972d3]",
  CNAME: "bg-[#8c4fff]/15 text-[#8c4fff]",
  TXT: "bg-[#037f0c]/15 text-[#037f0c]",
  MX: "bg-[#ec7211]/15 text-[#ec7211]",
  NS: "bg-[#5f6b7a]/20 text-[#5f6b7a] dark:text-[#b8c4d0]",
  SOA: "bg-[#5f6b7a]/20 text-[#5f6b7a] dark:text-[#b8c4d0]",
  PTR: "bg-[#0073bb]/15 text-[#0073bb]",
  SRV: "bg-[#d91515]/15 text-[#d91515]",
  CAA: "bg-[#8d6605]/15 text-[#8d6605]",
};

interface HostedZoneDetailViewProps {
  zoneId: string;
  onZoneLoaded?: (zone: HostedZone) => void;
}

export function HostedZoneDetailView({
  zoneId,
  onZoneLoaded,
}: HostedZoneDetailViewProps) {
  const router = useRouter();
  const { notify } = useNotifications();

  const [zone, setZone] = useState<HostedZone | null>(null);
  const [zoneLoading, setZoneLoading] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Records state
  const [records, setRecords] = useState<DnsRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | RecordType>("all");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DnsRecord | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Bulk TTL modal
  const [bulkTtlOpen, setBulkTtlOpen] = useState(false);
  const [bulkTtlValue, setBulkTtlValue] = useState(300);
  const [savingBulkTtl, setSavingBulkTtl] = useState(false);

  // Delete records modal
  const [deleteRecordsTarget, setDeleteRecordsTarget] = useState<
    DnsRecord[] | null
  >(null);
  const [deletingRecords, setDeletingRecords] = useState(false);

  // Edit zone modal
  const [editZoneOpen, setEditZoneOpen] = useState(false);
  const [editZoneDesc, setEditZoneDesc] = useState("");
  const [savingZone, setSavingZone] = useState(false);

  // Delete zone modal
  const [deleteZoneOpen, setDeleteZoneOpen] = useState(false);
  const [deleteZoneConfirm, setDeleteZoneConfirm] = useState("");
  const [deletingZone, setDeletingZone] = useState(false);

  const loadZone = useCallback(async () => {
    setZoneLoading(true);
    try {
      const z = await api.getZone(zoneId);
      setZone(z);
      setEditZoneDesc(z.description);
      onZoneLoaded?.(z);
    } catch (err) {
      notify(
        "error",
        "Hosted zone not found",
        err instanceof ApiError ? err.message : "Could not load hosted zone"
      );
      router.push("/hosted-zones");
    } finally {
      setZoneLoading(false);
    }
  }, [zoneId, notify, router, onZoneLoaded]);

  const loadRecords = useCallback(async () => {
    setRecordsLoading(true);
    try {
      const res = await api.listRecords(zoneId, {
        page,
        page_size: pageSize,
        search,
        record_type: typeFilter,
        sort_by: sortBy,
        sort_dir: sortDir,
      });
      if (res.items.length === 0 && page > res.total_pages) {
        setPage(res.total_pages);
        return;
      }
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setSelectedIds((prev) =>
        prev.filter((id) => res.items.some((r) => r.id === id))
      );
    } catch (err) {
      notify(
        "error",
        "Failed to load DNS records",
        err instanceof ApiError ? err.message : "Unexpected error"
      );
    } finally {
      setRecordsLoading(false);
    }
  }, [zoneId, page, pageSize, search, typeFilter, sortBy, sortDir, notify]);

  useEffect(() => {
    loadZone();
  }, [loadZone]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Keyboard shortcuts inside Hosted Zone detail view
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isTextEditableTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        recordModalOpen ||
        importModalOpen ||
        exportModalOpen ||
        bulkTtlOpen ||
        deleteRecordsTarget ||
        editZoneOpen ||
        deleteZoneOpen ||
        hasOpenDialog()
      ) {
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === "c") {
        e.preventDefault();
        setEditingRecord(null);
        setRecordModalOpen(true);
      } else if (lower === "i") {
        e.preventDefault();
        setImportModalOpen(true);
      } else if (lower === "e") {
        e.preventDefault();
        setExportModalOpen(true);
      } else if (e.key === "Delete" && selectedIds.length > 0) {
        e.preventDefault();
        const deletable = records.filter(
          (r) => selectedIds.includes(r.id) && !r.is_default
        );
        if (deletable.length > 0) setDeleteRecordsTarget(deletable);
      } else if (e.key === "Escape" && selectedIds.length > 0) {
        setSelectedIds([]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    recordModalOpen,
    importModalOpen,
    exportModalOpen,
    bulkTtlOpen,
    deleteRecordsTarget,
    editZoneOpen,
    deleteZoneOpen,
    selectedIds,
    records,
  ]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore
    }
  };

  const toggleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  const allSelected =
    records.length > 0 && records.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(records.map((r) => r.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const refreshAll = () => {
    loadZone();
    loadRecords();
  };

  const handleBulkTtlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setSavingBulkTtl(true);
    try {
      const res = await api.bulkUpdateTtl(
        zoneId,
        selectedIds,
        Number(bulkTtlValue)
      );
      notify(
        "success",
        "TTL updated",
        `Updated TTL to ${res.ttl}s for ${res.updated_count} record(s).`
      );
      setBulkTtlOpen(false);
      loadRecords();
    } catch (err) {
      notify(
        "error",
        "Bulk TTL update failed",
        err instanceof ApiError ? err.message : "Could not update TTL"
      );
    } finally {
      setSavingBulkTtl(false);
    }
  };

  const handleConfirmDeleteRecords = async () => {
    if (!deleteRecordsTarget || deleteRecordsTarget.length === 0) return;
    setDeletingRecords(true);
    try {
      if (deleteRecordsTarget.length === 1) {
        await api.deleteRecord(zoneId, deleteRecordsTarget[0].id);
        notify(
          "success",
          "Record deleted",
          `Deleted ${deleteRecordsTarget[0].record_type} record ${deleteRecordsTarget[0].name}.`
        );
      } else {
        const res = await api.bulkDeleteRecords(
          zoneId,
          deleteRecordsTarget.map((r) => r.id)
        );
        notify(
          "success",
          "Records deleted",
          `Deleted ${res.deleted_count} record(s)${
            res.skipped_default_count > 0
              ? ` (${res.skipped_default_count} default apex record(s) skipped)`
              : ""
          }.`
        );
      }
      setDeleteRecordsTarget(null);
      setSelectedIds([]);
      refreshAll();
    } catch (err) {
      notify(
        "error",
        "Delete failed",
        err instanceof ApiError ? err.message : "Could not delete record(s)"
      );
    } finally {
      setDeletingRecords(false);
    }
  };

  const handleSaveZoneEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingZone(true);
    try {
      await api.updateZone(zoneId, { description: editZoneDesc });
      notify("success", "Hosted zone updated", "Description updated.");
      setEditZoneOpen(false);
      loadZone();
    } catch (err) {
      notify(
        "error",
        "Update failed",
        err instanceof ApiError ? err.message : "Could not update zone"
      );
    } finally {
      setSavingZone(false);
    }
  };

  const handleDeleteZone = async () => {
    if (deleteZoneConfirm.trim().toLowerCase() !== "delete") return;
    setDeletingZone(true);
    try {
      await api.deleteZone(zoneId);
      notify(
        "success",
        "Hosted zone deleted",
        `${zone?.name || zoneId} was permanently deleted.`
      );
      router.push("/hosted-zones");
    } catch (err) {
      notify(
        "error",
        "Delete failed",
        err instanceof ApiError ? err.message : "Could not delete hosted zone"
      );
      setDeletingZone(false);
    }
  };

  if (zoneLoading && !zone) {
    return (
      <div className="aws-card p-8 text-center text-[14px]">
        Loading hosted zone details...
      </div>
    );
  }

  if (!zone) return null;

  const selectedRecords = records.filter((r) => selectedIds.includes(r.id));
  const deletableSelected = selectedRecords.filter((r) => !r.is_default);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold leading-8">{zone.name}</h1>
            {zone.zone_type === "public" ? (
              <span className="inline-flex items-center gap-1 rounded bg-[#037f0c]/15 px-2.5 py-0.5 text-[12px] font-semibold text-[#037f0c]">
                <Globe className="h-3.5 w-3.5" />
                Public hosted zone
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded bg-[#8c4fff]/15 px-2.5 py-0.5 text-[12px] font-semibold text-[#8c4fff]">
                <Lock className="h-3.5 w-3.5" />
                Private hosted zone
              </span>
            )}
          </div>
          <p
            className="mt-1 font-mono text-[12px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Hosted zone ID: {zone.id}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="aws-btn-secondary"
            title="Import BIND zone file (i)"
          >
            <FileUp className="h-4 w-4" />
            Import zone file
          </button>
          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className="aws-btn-secondary"
            title="Export zone as BIND or JSON (e)"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            type="button"
            onClick={() => setEditZoneOpen(true)}
            className="aws-btn-secondary"
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteZoneConfirm("");
              setDeleteZoneOpen(true);
            }}
            className="aws-btn-secondary text-[#d91515]"
          >
            <Trash2 className="h-4 w-4" />
            Delete zone
          </button>
        </div>
      </div>

      {/* Expandable Hosted Zone Details Card */}
      <div className="aws-card overflow-hidden">
        <button
          type="button"
          onClick={() => setDetailsOpen((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-black/[0.02]"
        >
          <span className="text-[16px] font-bold">Hosted zone details</span>
          {detailsOpen ? (
            <ChevronUp className="h-5 w-5" />
          ) : (
            <ChevronDown className="h-5 w-5" />
          )}
        </button>

        {detailsOpen && (
          <div
            className="grid grid-cols-1 gap-6 border-t px-5 py-4 md:grid-cols-3"
            style={{ borderColor: "var(--aws-border)" }}
          >
            <div className="space-y-3 text-[13px]">
              <div>
                <div
                  className="text-[12px] font-bold"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Hosted zone name
                </div>
                <div className="mt-0.5 font-mono font-semibold">
                  {zone.name}
                </div>
              </div>
              <div>
                <div
                  className="text-[12px] font-bold"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Hosted zone ID
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono">
                  <span>{zone.id}</span>
                  <button
                    type="button"
                    onClick={() => copyText("zid", zone.id)}
                    className="rounded p-1 hover:bg-black/10"
                    title="Copy hosted zone ID"
                  >
                    {copiedKey === "zid" ? (
                      <Check className="h-3.5 w-3.5 text-[#037f0c]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <div
                  className="text-[12px] font-bold"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Record count
                </div>
                <div className="mt-0.5 font-mono">{zone.record_count}</div>
              </div>
            </div>

            <div className="space-y-3 text-[13px]">
              <div>
                <div
                  className="text-[12px] font-bold"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Description
                </div>
                <div className="mt-0.5">{zone.description || "-"}</div>
              </div>
              <div>
                <div
                  className="text-[12px] font-bold"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Type
                </div>
                <div className="mt-0.5 capitalize">
                  {zone.zone_type} hosted zone
                </div>
              </div>
              {zone.zone_type === "private" && (
                <div>
                  <div
                    className="text-[12px] font-bold"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    Associated VPC
                  </div>
                  <div className="mt-0.5 font-mono text-[12px]">
                    {zone.vpc_id} ({zone.vpc_region})
                  </div>
                </div>
              )}
              {Object.keys(zone.tags || {}).length > 0 && (
                <div>
                  <div
                    className="text-[12px] font-bold"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    Tags
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {Object.entries(zone.tags).map(([k, v]) => (
                      <span
                        key={k}
                        className="rounded border px-2 py-0.5 font-mono text-[11px]"
                        style={{
                          borderColor: "var(--aws-border)",
                          backgroundColor: "var(--aws-code-bg)",
                        }}
                      >
                        {k}: {v}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="text-[13px]">
              <div className="mb-1 flex items-center justify-between">
                <span
                  className="text-[12px] font-bold"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Name servers
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText("all-ns", zone.name_servers.join("\n"))
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                  style={{ color: "var(--aws-blue)" }}
                >
                  {copiedKey === "all-ns" ? (
                    <>
                      <Check className="h-3 w-3" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy all
                    </>
                  )}
                </button>
              </div>
              <div
                className="space-y-1 rounded border p-2.5 font-mono text-[12px]"
                style={{
                  borderColor: "var(--aws-border)",
                  backgroundColor: "var(--aws-code-bg)",
                }}
              >
                {zone.name_servers.map((ns) => (
                  <div key={ns}>{ns}</div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* DNS Records Table Card */}
      <div className="aws-card overflow-hidden">
        {/* Card Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--aws-border)" }}
        >
          <h2 className="text-[18px] font-bold">
            Records{" "}
            <span
              className="text-[15px] font-normal"
              style={{ color: "var(--aws-text-muted)" }}
            >
              ({total})
            </span>
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refreshAll}
              className="aws-btn-secondary px-2.5"
              title="Refresh records"
            >
              <RefreshCw
                className={`h-4 w-4 ${recordsLoading ? "animate-spin" : ""}`}
              />
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => {
                setBulkTtlValue(300);
                setBulkTtlOpen(true);
              }}
              className="aws-btn-secondary"
              title="Bulk update TTL for selected records"
            >
              <Clock className="h-4 w-4" />
              Edit TTL ({selectedIds.length})
            </button>

            <button
              type="button"
              disabled={deletableSelected.length === 0}
              onClick={() => setDeleteRecordsTarget(deletableSelected)}
              className="aws-btn-secondary text-[#d91515]"
              title="Delete selected records"
            >
              <Trash2 className="h-4 w-4" />
              Delete ({deletableSelected.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setRecordModalOpen(true);
              }}
              className="aws-btn-orange"
              title="Create record (c)"
            >
              <Plus className="h-4 w-4" />
              Create record
            </button>
          </div>
        </div>

        {/* Search, Type Filter & Pagination Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
          style={{ borderColor: "var(--aws-border)" }}
        >
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <div className="relative w-full sm:w-80">
              <Search
                className="pointer-events-none absolute left-2.5 top-2 h-4 w-4"
                style={{ color: "var(--aws-text-muted)" }}
              />
              <input
                data-table-search="true"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search records by name or value (/)"
                className="aws-input w-full !pl-9"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as "all" | RecordType);
                setPage(1);
              }}
              className="aws-input font-mono text-[13px]"
              aria-label="Filter by record type"
            >
              {RECORD_FILTER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === "all" ? "All record types" : `Type: ${t}`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 text-[13px]">
            <label className="flex items-center gap-1.5">
              <span style={{ color: "var(--aws-text-muted)" }}>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="aws-input py-1 text-[12px]"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="aws-btn-secondary px-2 py-1"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-semibold">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="aws-btn-secondary px-2 py-1"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Records Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr
                className="whitespace-nowrap border-b text-[12px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: "var(--aws-table-header)",
                  borderColor: "var(--aws-border)",
                  color: "var(--aws-text-secondary)",
                }}
              >
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all records"
                    className="h-4 w-4 accent-[#0972d3]"
                  />
                </th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Record name
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("record_type")}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Type
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("routing_policy")}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Routing policy
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-2.5">Alias</th>
                <th className="px-4 py-2.5">Value / Route traffic to</th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("ttl")}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    TTL (seconds)
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--aws-border)" }}>
              {recordsLoading && records.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    Loading DNS records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center">
                    <div className="font-bold">No matching DNS records</div>
                    <p
                      className="mt-1 text-[13px]"
                      style={{ color: "var(--aws-text-muted)" }}
                    >
                      Try clearing filters or click &quot;Create record&quot; to
                      add a DNS record.
                    </p>
                  </td>
                </tr>
              ) : (
                records.map((rec) => {
                  const isSelected = selectedIds.includes(rec.id);
                  const badgeCls =
                    TYPE_BADGE_COLORS[rec.record_type] ||
                    "bg-black/10 text-inherit";
                  return (
                    <tr
                      key={rec.id}
                      style={{
                        backgroundColor: isSelected
                          ? "var(--aws-row-selected)"
                          : undefined,
                        borderColor: "var(--aws-border)",
                      }}
                      className="align-top transition-colors hover:bg-black/[0.02]"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(rec.id)}
                          aria-label={`Select ${rec.name} ${rec.record_type}`}
                          className="h-4 w-4 accent-[#0972d3]"
                        />
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">
                        <div>{rec.name}</div>
                        {rec.is_default && (
                          <span
                            className="mt-1 inline-block rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold"
                            style={{
                              backgroundColor: "var(--aws-bg-badge)",
                              color: "var(--aws-text-muted)",
                            }}
                          >
                            Default apex
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded px-2 py-0.5 font-mono text-[12px] font-bold ${badgeCls}`}
                        >
                          {rec.record_type}
                        </span>
                      </td>
                      <td className="px-4 py-3">{rec.routing_policy}</td>
                      <td className="px-4 py-3">
                        {rec.is_alias ? "Yes" : "No"}
                      </td>
                      <td className="max-w-md px-4 py-3 font-mono text-[12px]">
                        {rec.is_alias ? (
                          <div>
                            <span className="font-sans text-[11px] font-bold text-[#0972d3]">
                              ALIAS{" "}
                            </span>
                            {rec.alias_target}
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            {rec.values.map((val, i) => (
                              <div key={i} className="break-all">
                                {val}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {rec.is_alias ? "-" : rec.ttl}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRecord(rec);
                              setRecordModalOpen(true);
                            }}
                            className="rounded border px-2 py-1 text-[12px] font-semibold hover:bg-black/5"
                            style={{ borderColor: "var(--aws-border-strong)" }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={rec.is_default}
                            onClick={() => setDeleteRecordsTarget([rec])}
                            title={
                              rec.is_default
                                ? "Default apex NS/SOA records cannot be deleted"
                                : "Delete record"
                            }
                            className="rounded border px-2 py-1 text-[12px] font-semibold text-[#d91515] hover:bg-[#d91515]/10 disabled:cursor-not-allowed disabled:opacity-35"
                            style={{ borderColor: "var(--aws-border-strong)" }}
                          >
                            <Trash2 className="inline h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <RecordFormModal
        open={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        zoneId={zone.id}
        zoneName={zone.name}
        editingRecord={editingRecord}
        onSaved={refreshAll}
      />

      <BindImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        zoneId={zone.id}
        zoneName={zone.name}
        onImported={refreshAll}
      />

      <ZoneExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        zoneId={zone.id}
        zoneName={zone.name}
      />

      {/* Bulk Edit TTL Modal */}
      <Modal
        open={bulkTtlOpen}
        onClose={() => setBulkTtlOpen(false)}
        title={`Bulk edit TTL (${selectedIds.length} selected)`}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setBulkTtlOpen(false)}
              className="aws-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="bulk-ttl-form"
              disabled={savingBulkTtl}
              className="aws-btn-primary"
            >
              {savingBulkTtl ? "Updating..." : "Update TTL"}
            </button>
          </>
        }
      >
        <form id="bulk-ttl-form" onSubmit={handleBulkTtlSubmit} className="space-y-3">
          <p className="text-[13px]" style={{ color: "var(--aws-text-muted)" }}>
            Set a new Time-to-Live (TTL) in seconds for all{" "}
            {selectedIds.length} selected DNS record(s).
          </p>
          <div>
            <label className="mb-1 block text-[13px] font-bold">
              TTL (seconds)
            </label>
            <input
              type="number"
              min={0}
              max={2147483647}
              required
              value={bulkTtlValue}
              onChange={(e) => setBulkTtlValue(Number(e.target.value))}
              className="aws-input w-full font-mono"
            />
          </div>
        </form>
      </Modal>

      {/* Delete Record(s) Modal */}
      <Modal
        open={Boolean(deleteRecordsTarget)}
        onClose={() => setDeleteRecordsTarget(null)}
        title={
          deleteRecordsTarget && deleteRecordsTarget.length > 1
            ? `Delete ${deleteRecordsTarget.length} DNS records`
            : "Delete DNS record"
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteRecordsTarget(null)}
              className="aws-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingRecords}
              onClick={handleConfirmDeleteRecords}
              className="rounded-[4px] bg-[#d91515] px-4 py-1.5 text-[14px] font-bold text-white hover:bg-[#b81010]"
            >
              {deletingRecords ? "Deleting..." : "Delete"}
            </button>
          </>
        }
      >
        <div className="space-y-3 text-[13px]">
          <p>
            Are you sure you want to permanently delete the following DNS
            record(s) from <span className="font-mono font-bold">{zone.name}</span>?
          </p>
          {deleteRecordsTarget && (
            <ul className="max-h-48 list-disc overflow-y-auto pl-5 font-mono text-[12px]">
              {deleteRecordsTarget.map((r) => (
                <li key={r.id}>
                  {r.name} ({r.record_type})
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>

      {/* Edit Zone Modal */}
      <Modal
        open={editZoneOpen}
        onClose={() => setEditZoneOpen(false)}
        title={`Edit hosted zone: ${zone.name}`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditZoneOpen(false)}
              className="aws-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="detail-edit-zone-form"
              disabled={savingZone}
              className="aws-btn-primary"
            >
              {savingZone ? "Saving..." : "Save changes"}
            </button>
          </>
        }
      >
        <form
          id="detail-edit-zone-form"
          onSubmit={handleSaveZoneEdit}
          className="space-y-3"
        >
          <div>
            <label className="mb-1 block text-[13px] font-bold">
              Description
            </label>
            <textarea
              rows={3}
              maxLength={256}
              value={editZoneDesc}
              onChange={(e) => setEditZoneDesc(e.target.value)}
              className="aws-input w-full"
            />
          </div>
        </form>
      </Modal>

      {/* Delete Zone Modal */}
      <Modal
        open={deleteZoneOpen}
        onClose={() => setDeleteZoneOpen(false)}
        title={`Delete hosted zone: ${zone.name}`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteZoneOpen(false)}
              className="aws-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                deletingZone ||
                deleteZoneConfirm.trim().toLowerCase() !== "delete"
              }
              onClick={handleDeleteZone}
              className="rounded-[4px] bg-[#d91515] px-4 py-1.5 text-[14px] font-bold text-white hover:bg-[#b81010] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {deletingZone ? "Deleting..." : "Delete hosted zone"}
            </button>
          </>
        }
      >
        <div className="space-y-3 text-[13px]">
          <div className="rounded border border-[#d91515] bg-[#d91515]/10 p-3 text-[#d91515]">
            <strong>Warning:</strong> This permanently deletes{" "}
            <span className="font-mono">{zone.name}</span> and all{" "}
            {zone.record_count} DNS records inside it.
          </div>
          <div>
            <label className="mb-1 block font-bold">
              Type <span className="font-mono">delete</span> to confirm:
            </label>
            <input
              type="text"
              value={deleteZoneConfirm}
              onChange={(e) => setDeleteZoneConfirm(e.target.value)}
              placeholder="delete"
              className="aws-input w-full font-mono"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
