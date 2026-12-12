"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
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
import type { HostedZone, ZoneType } from "@/types/route53";

export function HostedZonesView() {
  const router = useRouter();
  const { notify } = useNotifications();

  const [zones, setZones] = useState<HostedZone[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [zoneTypeFilter, setZoneTypeFilter] = useState<"all" | ZoneType>("all");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [loading, setLoading] = useState(true);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Edit modal
  const [editingZone, setEditingZone] = useState<HostedZone | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editType, setEditType] = useState<ZoneType>("public");
  const [editVpcId, setEditVpcId] = useState("");
  const [editVpcRegion, setEditVpcRegion] = useState("us-east-1");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<HostedZone[] | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fetchZones = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listZones({
        page,
        page_size: pageSize,
        search,
        zone_type: zoneTypeFilter,
        sort_by: sortBy,
        sort_dir: sortDir,
      });
      if (res.items.length === 0 && page > res.total_pages) {
        setPage(res.total_pages);
        return;
      }
      setZones(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setSelectedIds((prev) =>
        prev.filter((id) => res.items.some((z) => z.id === id))
      );
    } catch (err) {
      notify(
        "error",
        "Failed to load hosted zones",
        err instanceof ApiError ? err.message : "Unexpected error"
      );
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, zoneTypeFilter, sortBy, sortDir, notify]);

  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  // Keyboard shortcuts on Hosted Zones list (`c` to create, `Delete` to delete selected, `Escape` to clear selection)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isTextEditableTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (editingZone || deleteTarget || hasOpenDialog()) return;

      const lower = e.key.toLowerCase();
      if (lower === "c") {
        e.preventDefault();
        router.push("/hosted-zones/new");
      } else if (e.key === "Delete" && selectedIds.length > 0) {
        e.preventDefault();
        const targets = zones.filter((z) => selectedIds.includes(z.id));
        if (targets.length > 0) openDeleteModal(targets);
      } else if (e.key === "Escape" && selectedIds.length > 0) {
        setSelectedIds([]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [router, editingZone, deleteTarget, selectedIds, zones]);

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
    zones.length > 0 && zones.every((z) => selectedIds.includes(z.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(zones.map((z) => z.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const openEditModal = (z: HostedZone) => {
    setEditingZone(z);
    setEditDesc(z.description);
    setEditType(z.zone_type);
    setEditVpcId(z.vpc_id || "");
    setEditVpcRegion(z.vpc_region || "us-east-1");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingZone) return;
    setSavingEdit(true);
    try {
      await api.updateZone(editingZone.id, {
        description: editDesc,
        zone_type: editType,
        vpc_id: editType === "private" ? editVpcId : "",
        vpc_region: editType === "private" ? editVpcRegion : "",
      });
      notify(
        "success",
        "Hosted zone updated",
        `Saved changes to ${editingZone.name}.`
      );
      setEditingZone(null);
      fetchZones();
    } catch (err) {
      notify(
        "error",
        "Update failed",
        err instanceof ApiError ? err.message : "Could not update hosted zone"
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const openDeleteModal = (targets: HostedZone[]) => {
    setDeleteTarget(targets);
    setDeleteConfirmText("");
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteConfirmText.trim().toLowerCase() !== "delete") {
      return;
    }
    setDeleting(true);
    try {
      if (deleteTarget.length === 1) {
        await api.deleteZone(deleteTarget[0].id);
        notify(
          "success",
          "Hosted zone deleted",
          `${deleteTarget[0].name} and all its DNS records were removed.`
        );
      } else {
        const res = await api.bulkDeleteZones(deleteTarget.map((z) => z.id));
        notify(
          "success",
          "Bulk delete completed",
          `Deleted ${res.deleted_count} hosted zone(s).`
        );
      }
      setDeleteTarget(null);
      setSelectedIds([]);
      fetchZones();
    } catch (err) {
      notify(
        "error",
        "Delete failed",
        err instanceof ApiError ? err.message : "Could not delete hosted zone(s)"
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkExportJson = async () => {
    if (selectedIds.length === 0) return;
    try {
      const data = await api.bulkExportZones(selectedIds);
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `route53-hosted-zones-export.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify(
        "success",
        "Exported hosted zones",
        `Downloaded JSON export for ${selectedIds.length} hosted zone(s).`
      );
    } catch (err) {
      notify(
        "error",
        "Export failed",
        err instanceof ApiError ? err.message : "Could not export zones"
      );
    }
  };

  const selectedZones = zones.filter((z) => selectedIds.includes(z.id));

  return (
    <div className="space-y-4">
      {/* AWS Info Banner */}
      <div
        className="flex items-start justify-between gap-3 rounded-[8px] border px-4 py-3 text-[13px]"
        style={{
          borderColor: "var(--aws-blue)",
          backgroundColor: "var(--aws-row-selected)",
        }}
      >
        <div>
          <span className="font-bold">Amazon Route 53 Hosted Zones:</span> A
          hosted zone is a container for records, and records contain
          information about how you want to route traffic for a specific domain,
          such as <span className="font-mono">example.com</span>, and its
          subdomains.
        </div>
      </div>

      {/* Main Table Card */}
      <div className="aws-card overflow-hidden">
        {/* Table Header & Actions */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--aws-border)" }}
        >
          <div>
            <h1 className="text-[20px] font-bold leading-7">
              Hosted zones{" "}
              <span
                className="text-[16px] font-normal"
                style={{ color: "var(--aws-text-muted)" }}
              >
                ({total})
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchZones}
              className="aws-btn-secondary px-2.5"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleBulkExportJson}
              className="aws-btn-secondary"
              title="Export selected zones as JSON"
            >
              <Download className="h-4 w-4" />
              Export JSON ({selectedIds.length})
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => openDeleteModal(selectedZones)}
              className="aws-btn-secondary text-[#d91515]"
            >
              <Trash2 className="h-4 w-4" />
              Delete ({selectedIds.length})
            </button>

            <Link href="/hosted-zones/new" className="aws-btn-orange">
              <Plus className="h-4 w-4" />
              Create hosted zone
            </Link>
          </div>
        </div>

        {/* Search, Filter & Pagination Top Bar */}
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
                placeholder="Search hosted zones by domain, ID, or description (/)"
                className="aws-input w-full !pl-9"
              />
            </div>

            <select
              value={zoneTypeFilter}
              onChange={(e) => {
                setZoneTypeFilter(e.target.value as "all" | ZoneType);
                setPage(1);
              }}
              className="aws-input"
              aria-label="Filter by zone type"
            >
              <option value="all">All types</option>
              <option value="public">Public hosted zones</option>
              <option value="private">Private hosted zones</option>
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

        {/* Hosted Zones Table */}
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
                    aria-label="Select all hosted zones"
                    className="h-4 w-4 accent-[#0972d3]"
                  />
                </th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Hosted zone name
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("zone_type")}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Type
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("record_count")}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Record count
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-2.5">Description</th>
                <th className="px-4 py-2.5">Hosted zone ID</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--aws-border)" }}>
              {loading && zones.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    Loading hosted zones...
                  </td>
                </tr>
              ) : zones.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="mx-auto max-w-md space-y-2">
                      <div className="text-[15px] font-bold">
                        No hosted zones found
                      </div>
                      <p
                        className="text-[13px]"
                        style={{ color: "var(--aws-text-muted)" }}
                      >
                        {search || zoneTypeFilter !== "all"
                          ? "Try adjusting your search query or type filter."
                          : "Create your first hosted zone to start managing DNS records."}
                      </p>
                      <div className="pt-2">
                        <Link href="/hosted-zones/new" className="aws-btn-primary">
                          <Plus className="h-4 w-4" />
                          Create hosted zone
                        </Link>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                zones.map((z) => {
                  const isSelected = selectedIds.includes(z.id);
                  return (
                    <tr
                      key={z.id}
                      style={{
                        backgroundColor: isSelected
                          ? "var(--aws-row-selected)"
                          : undefined,
                        borderColor: "var(--aws-border)",
                      }}
                      className="transition-colors hover:bg-black/[0.02]"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(z.id)}
                          aria-label={`Select ${z.name}`}
                          className="h-4 w-4 accent-[#0972d3]"
                        />
                      </td>
                      <td className="px-4 py-3 font-bold">
                        <Link
                          href={`/hosted-zones/${z.id}`}
                          className="hover:underline"
                          style={{ color: "var(--aws-blue)" }}
                        >
                          {z.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {z.zone_type === "public" ? (
                          <span className="inline-flex items-center gap-1 rounded bg-[#037f0c]/15 px-2 py-0.5 text-[12px] font-semibold text-[#037f0c]">
                            <Globe className="h-3 w-3" />
                            Public
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-[#8c4fff]/15 px-2 py-0.5 text-[12px] font-semibold text-[#8c4fff]">
                            <Lock className="h-3 w-3" />
                            Private
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono">{z.record_count}</td>
                      <td
                        className="max-w-xs truncate px-4 py-3"
                        style={{ color: "var(--aws-text-secondary)" }}
                        title={z.description || "-"}
                      >
                        {z.description || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5 font-mono text-[12px]">
                          <span>{z.id}</span>
                          <button
                            type="button"
                            onClick={() => copyId(z.id)}
                            title="Copy hosted zone ID"
                            className="rounded p-1 hover:bg-black/10"
                          >
                            {copiedId === z.id ? (
                              <Check className="h-3.5 w-3.5 text-[#037f0c]" />
                            ) : (
                              <Copy
                                className="h-3.5 w-3.5"
                                style={{ color: "var(--aws-text-muted)" }}
                              />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(z)}
                            className="rounded border px-2 py-1 text-[12px] font-semibold hover:bg-black/5"
                            style={{ borderColor: "var(--aws-border-strong)" }}
                            title="Edit hosted zone"
                          >
                            <Edit3 className="inline h-3.5 w-3.5 mr-1" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal([z])}
                            className="rounded border px-2 py-1 text-[12px] font-semibold text-[#d91515] hover:bg-[#d91515]/10"
                            style={{ borderColor: "var(--aws-border-strong)" }}
                            title="Delete hosted zone"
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

      {/* Edit Hosted Zone Modal */}
      <Modal
        open={Boolean(editingZone)}
        onClose={() => setEditingZone(null)}
        title={`Edit hosted zone: ${editingZone?.name || ""}`}
        subtitle={editingZone ? `Hosted zone ID: ${editingZone.id}` : undefined}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingZone(null)}
              className="aws-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-zone-form"
              disabled={savingEdit}
              className="aws-btn-primary"
            >
              {savingEdit ? "Saving..." : "Save changes"}
            </button>
          </>
        }
      >
        <form id="edit-zone-form" onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="mb-1 block text-[13px] font-bold">
              Description
            </label>
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              maxLength={256}
              className="aws-input w-full"
              placeholder="Optional description for this hosted zone"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-bold">Type</label>
            <select
              value={editType}
              onChange={(e) => setEditType(e.target.value as ZoneType)}
              className="aws-input w-full"
            >
              <option value="public">Public hosted zone</option>
              <option value="private">Private hosted zone</option>
            </select>
          </div>

          {editType === "private" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13px] font-bold">
                  VPC ID
                </label>
                <input
                  type="text"
                  required
                  value={editVpcId}
                  onChange={(e) => setEditVpcId(e.target.value)}
                  className="aws-input w-full font-mono"
                  placeholder="vpc-0a1b2c3d4e5f67890"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-bold">
                  VPC Region
                </label>
                <select
                  value={editVpcRegion}
                  onChange={(e) => setEditVpcRegion(e.target.value)}
                  className="aws-input w-full"
                >
                  <option value="us-east-1">US East (N. Virginia) us-east-1</option>
                  <option value="us-west-2">US West (Oregon) us-west-2</option>
                  <option value="eu-west-1">Europe (Ireland) eu-west-1</option>
                  <option value="ap-south-1">Asia Pacific (Mumbai) ap-south-1</option>
                </select>
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Delete Hosted Zone(s) Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={
          deleteTarget && deleteTarget.length > 1
            ? `Delete ${deleteTarget.length} hosted zones`
            : `Delete hosted zone`
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="aws-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                deleting ||
                deleteConfirmText.trim().toLowerCase() !== "delete"
              }
              onClick={handleConfirmDelete}
              className="rounded-[4px] bg-[#d91515] px-4 py-1.5 text-[14px] font-bold text-white hover:bg-[#b81010] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </>
        }
      >
        <div className="space-y-3 text-[13px]">
          <div className="rounded border border-[#d91515] bg-[#d91515]/10 p-3 text-[#d91515]">
            <strong>Warning:</strong> Deleting a hosted zone permanently removes
            the zone and all associated DNS records from SQLite.
          </div>
          {deleteTarget && (
            <ul className="list-disc pl-5 font-mono text-[12px]">
              {deleteTarget.map((z) => (
                <li key={z.id}>
                  {z.name} ({z.id}) — {z.record_count} record(s)
                </li>
              ))}
            </ul>
          )}
          <div>
            <label className="mb-1 block font-bold">
              To confirm deletion, type <span className="font-mono">delete</span>{" "}
              in the field:
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="delete"
              className="aws-input w-full font-mono"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
