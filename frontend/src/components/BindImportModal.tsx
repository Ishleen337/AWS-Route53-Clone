"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, FileUp, Sparkles } from "lucide-react";
import { Modal } from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import { useNotifications } from "@/context/NotificationContext";
import type { BindImportResponse } from "@/types/route53";

interface BindImportModalProps {
  open: boolean;
  onClose: () => void;
  zoneId: string;
  zoneName: string;
  onImported: () => void;
}

export function BindImportModal({
  open,
  onClose,
  zoneId,
  zoneName,
  onImported,
}: BindImportModalProps) {
  const { notify } = useNotifications();
  const [content, setContent] = useState("");
  const [overwrite, setOverwrite] = useState(false);
  const [preview, setPreview] = useState<BindImportResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadSample = () => {
    setContent(`$ORIGIN ${zoneName}.
$TTL 300

; Web & API endpoints
@       IN  A       54.239.28.90
www     IN  CNAME   ${zoneName}.
api     IN  A       54.239.29.100
v6      IN  AAAA    2001:db8::42

; Mail & Verification
@       IN  MX      10 mail.${zoneName}.
@       IN  TXT     "v=spf1 include:_spf.google.com ~all"
_sip._tcp IN SRV    10 5 5060 sip.${zoneName}.
@       IN  CAA     0 issue "letsencrypt.org"
`);
    setPreview(null);
    setError("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setContent(text);
    setPreview(null);
    setError("");
  };

  const handlePreview = async () => {
    if (!content.trim()) {
      setError("Paste BIND zone file contents or upload a .zone file first.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await api.importBind(zoneId, {
        zone_file_content: content,
        overwrite_existing: overwrite,
        dry_run: true,
      });
      setPreview(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to parse zone file."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!content.trim()) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.importBind(zoneId, {
        zone_file_content: content,
        overwrite_existing: overwrite,
        dry_run: false,
      });
      notify(
        "success",
        "Zone file imported",
        `Created ${res.created_count}, updated ${res.updated_count}, skipped ${res.skipped_count} record(s).`
      );
      onImported();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Import failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import zone file (BIND format)"
      subtitle={`Target hosted zone: ${zoneName}`}
      size="xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="aws-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || !content.trim()}
            onClick={handlePreview}
            className="aws-btn-secondary"
          >
            Parse &amp; Preview
          </button>
          <button
            type="button"
            disabled={loading || !content.trim()}
            onClick={handleImport}
            className="aws-btn-orange"
          >
            {loading ? "Importing..." : "Import records"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded border border-[#d91515] bg-[#d91515]/10 p-3 text-[13px] text-[#d91515]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="aws-btn-secondary cursor-pointer">
            <FileUp className="h-4 w-4" />
            Upload .zone / .txt file
            <input
              type="file"
              accept=".zone,.txt,.db,text/plain"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={loadSample}
            className="aws-btn-secondary"
          >
            <Sparkles className="h-4 w-4 text-[#ec7211]" />
            Load sample BIND template
          </button>
        </div>

        <div>
          <label className="mb-1 block text-[13px] font-bold">
            Zone file contents
          </label>
          <textarea
            rows={9}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setPreview(null);
            }}
            placeholder={`$ORIGIN ${zoneName}.\n$TTL 300\nwww     IN  A   192.0.2.10`}
            className="aws-input w-full font-mono text-[12px]"
          />
        </div>

        <label className="flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={overwrite}
            onChange={(e) => setOverwrite(e.target.checked)}
            className="h-4 w-4 accent-[#0972d3]"
          />
          <span>
            Overwrite existing non-default records with matching name &amp; type
          </span>
        </label>

        {preview && (
          <div
            className="space-y-2 rounded border p-3"
            style={{ borderColor: "var(--aws-border)" }}
          >
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#037f0c]">
              <CheckCircle2 className="h-4 w-4" />
              Parsed {preview.parsed_count} valid record(s)
            </div>

            {preview.warnings.length > 0 && (
              <div className="rounded border border-[#8d6605] bg-[#8d6605]/10 p-2 text-[12px] text-[#8d6605]">
                <div className="font-bold">Warnings:</div>
                <ul className="list-disc pl-4">
                  {preview.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="max-h-48 overflow-y-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr
                    className="border-b font-bold"
                    style={{ borderColor: "var(--aws-border)" }}
                  >
                    <th className="py-1.5 pr-3">Name</th>
                    <th className="py-1.5 pr-3">Type</th>
                    <th className="py-1.5 pr-3">TTL</th>
                    <th className="py-1.5">Value(s)</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--aws-border)" }}>
                  {preview.records.map((r, i) => (
                    <tr key={`${r.name}-${r.record_type}-${i}`}>
                      <td className="py-1.5 pr-3 font-mono">{r.name}</td>
                      <td className="py-1.5 pr-3 font-bold">{r.record_type}</td>
                      <td className="py-1.5 pr-3 font-mono">{r.ttl}</td>
                      <td className="py-1.5 font-mono">{r.values.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
