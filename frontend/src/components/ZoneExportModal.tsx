"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Modal } from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import { useNotifications } from "@/context/NotificationContext";

interface ZoneExportModalProps {
  open: boolean;
  onClose: () => void;
  zoneId: string;
  zoneName: string;
}

export function ZoneExportModal({
  open,
  onClose,
  zoneId,
  zoneName,
}: ZoneExportModalProps) {
  const { notify } = useNotifications();
  const [format, setFormat] = useState<"bind" | "json">("bind");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const load = async () => {
      try {
        if (format === "bind") {
          const txt = await api.exportZoneBind(zoneId);
          setContent(txt);
        } else {
          const obj = await api.exportZoneJson(zoneId);
          setContent(JSON.stringify(obj, null, 2));
        }
      } catch (err) {
        notify(
          "error",
          "Export failed",
          err instanceof ApiError ? err.message : "Could not load export preview"
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [open, format, zoneId, notify]);

  const handleDownload = () => {
    const ext = format === "bind" ? "zone" : "json";
    const mime = format === "bind" ? "text/plain" : "application/json";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${zoneName}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    notify(
      "success",
      "Export downloaded",
      `Saved ${zoneName}.${ext} (${format.toUpperCase()}).`
    );
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Export hosted zone: ${zoneName}`}
      subtitle="Download or copy records in BIND zone file or structured JSON format"
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="aws-btn-secondary">
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={loading || !content}
            className="aws-btn-secondary"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#037f0c]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || !content}
            className="aws-btn-primary"
          >
            <Download className="h-4 w-4" />
            Download .{format === "bind" ? "zone" : "json"}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFormat("bind")}
            className={
              format === "bind" ? "aws-btn-primary" : "aws-btn-secondary"
            }
          >
            BIND Zone File (.zone)
          </button>
          <button
            type="button"
            onClick={() => setFormat("json")}
            className={
              format === "json" ? "aws-btn-primary" : "aws-btn-secondary"
            }
          >
            JSON (.json)
          </button>
        </div>

        <pre
          className="max-h-96 overflow-auto rounded border p-3 font-mono text-[12px] leading-5"
          style={{
            borderColor: "var(--aws-border)",
            backgroundColor: "var(--aws-code-bg)",
          }}
        >
          {loading ? "Generating export..." : content}
        </pre>
      </div>
    </Modal>
  );
}
