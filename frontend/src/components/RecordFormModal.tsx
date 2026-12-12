"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Modal } from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import { useNotifications } from "@/context/NotificationContext";
import type { DnsRecord, RecordType, RoutingPolicy } from "@/types/route53";

const RECORD_TYPES: RecordType[] = [
  "A",
  "AAAA",
  "CNAME",
  "TXT",
  "MX",
  "NS",
  "PTR",
  "SRV",
  "CAA",
];

const ROUTING_POLICIES: RoutingPolicy[] = [
  "Simple",
  "Weighted",
  "Latency",
  "Failover",
  "Geolocation",
  "Multivalue answer",
];

const TYPE_HINTS: Record<
  RecordType,
  { label: string; placeholder: string; example: string }
> = {
  A: {
    label: "IPv4 address",
    placeholder: "192.0.2.1\n192.0.2.2",
    example: "Enter one IPv4 address per line (e.g., 54.239.28.85).",
  },
  AAAA: {
    label: "IPv6 address",
    placeholder: "2001:db8::1",
    example: "Enter one IPv6 address per line (e.g., 2600:9000:2100:1a00::1).",
  },
  CNAME: {
    label: "Canonical domain name",
    placeholder: "target.example.com",
    example: "Enter a domain name (cannot be used at the zone apex).",
  },
  TXT: {
    label: "Text value(s)",
    placeholder: '"v=spf1 include:_spf.google.com ~all"',
    example: "Enter one TXT string per line (quotes are added automatically if omitted).",
  },
  MX: {
    label: "Priority and mail server",
    placeholder: "10 mail1.example.com\n20 mail2.example.com",
    example: "Format: <priority> <mail-server> (e.g., 10 mail.example.com).",
  },
  NS: {
    label: "Name server(s)",
    placeholder: "ns1.subdomain.example.com",
    example: "Enter one authoritative name server hostname per line.",
  },
  PTR: {
    label: "Pointer target hostname",
    placeholder: "server.example.com",
    example: "Enter the canonical hostname for reverse DNS lookup.",
  },
  SRV: {
    label: "Priority, weight, port, and target",
    placeholder: "10 5 5060 sip.example.com",
    example: "Format: <priority> <weight> <port> <target>.",
  },
  CAA: {
    label: "Flag, tag, and CA domain",
    placeholder: '0 issue "amazon.com"\n0 issuewild "letsencrypt.org"',
    example: 'Format: <flag> <issue|issuewild|iodef> "<value>".',
  },
  SOA: {
    label: "Start of Authority",
    placeholder: "ns-100.awsdns-01.com. awsdns-hostmaster.amazon.com. 1 7200 900 1209600 86400",
    example: "7 space-separated SOA fields.",
  },
};

const TTL_PRESETS = [
  { label: "1m (60)", value: 60 },
  { label: "5m (300)", value: 300 },
  { label: "1h (3600)", value: 3600 },
  { label: "1d (86400)", value: 86400 },
  { label: "2d (172800)", value: 172800 },
];

const ALIAS_TARGET_PRESETS = [
  { label: "CloudFront", target: "d111111abcdef8.cloudfront.net" },
  { label: "ALB", target: "app-alb-1234567890.us-east-1.elb.amazonaws.com" },
  { label: "S3 Website", target: "s3-website-us-east-1.amazonaws.com" },
  { label: "API Gateway", target: "abc123def4.execute-api.us-east-1.amazonaws.com" },
];

interface RecordFormModalProps {
  open: boolean;
  onClose: () => void;
  zoneId: string;
  zoneName: string;
  editingRecord: DnsRecord | null;
  onSaved: () => void;
}

export function RecordFormModal({
  open,
  onClose,
  zoneId,
  zoneName,
  editingRecord,
  onSaved,
}: RecordFormModalProps) {
  const { notify } = useNotifications();

  const [name, setName] = useState("");
  const [recordType, setRecordType] = useState<RecordType>("A");
  const [ttl, setTtl] = useState(300);
  const [valuesText, setValuesText] = useState("");
  const [routingPolicy, setRoutingPolicy] = useState<RoutingPolicy>("Simple");
  const [isAlias, setIsAlias] = useState(false);
  const [aliasTarget, setAliasTarget] = useState("");
  const [evaluateHealth, setEvaluateHealth] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingRecord) {
      const prefix =
        editingRecord.name === zoneName
          ? ""
          : editingRecord.name.endsWith(`.${zoneName}`)
          ? editingRecord.name.slice(0, -(zoneName.length + 1))
          : editingRecord.name;
      setName(prefix);
      setRecordType(editingRecord.record_type);
      setTtl(editingRecord.ttl);
      setValuesText(editingRecord.values.join("\n"));
      setRoutingPolicy(editingRecord.routing_policy || "Simple");
      setIsAlias(editingRecord.is_alias);
      setAliasTarget(editingRecord.alias_target || "");
      setEvaluateHealth(editingRecord.evaluate_target_health);
    } else {
      setName("");
      setRecordType("A");
      setTtl(300);
      setValuesText("");
      setRoutingPolicy("Simple");
      setIsAlias(false);
      setAliasTarget("");
      setEvaluateHealth(false);
    }
  }, [open, editingRecord, zoneName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const parsedValues = valuesText
        .split(/\r?\n/)
        .map((v) => v.trim())
        .filter(Boolean);

      if (editingRecord) {
        await api.updateRecord(zoneId, editingRecord.id, {
          name,
          record_type: recordType,
          ttl: Number(ttl),
          values: parsedValues,
          routing_policy: routingPolicy,
          is_alias: isAlias,
          alias_target: aliasTarget,
          evaluate_target_health: evaluateHealth,
        });
        notify(
          "success",
          "Record updated",
          `Updated ${recordType} record for ${name ? `${name}.${zoneName}` : zoneName}.`
        );
      } else {
        await api.createRecord(zoneId, {
          name,
          record_type: recordType,
          ttl: Number(ttl),
          values: parsedValues,
          routing_policy: routingPolicy,
          is_alias: isAlias,
          alias_target: aliasTarget,
          evaluate_target_health: evaluateHealth,
        });
        notify(
          "success",
          "Record created",
          `Created ${recordType} record for ${name ? `${name}.${zoneName}` : zoneName}.`
        );
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save record.");
    } finally {
      setSaving(false);
    }
  };

  const hint = TYPE_HINTS[recordType] || TYPE_HINTS.A;
  const availableTypes: RecordType[] =
    editingRecord?.record_type === "SOA" ? ["SOA"] : RECORD_TYPES;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingRecord ? "Edit record" : "Create record"}
      subtitle={`Hosted zone: ${zoneName}`}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="aws-btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            form="record-form"
            disabled={saving}
            className="aws-btn-orange"
          >
            {saving
              ? "Saving..."
              : editingRecord
              ? "Save changes"
              : "Create record"}
          </button>
        </>
      }
    >
      <form id="record-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded border border-[#d91515] bg-[#d91515]/10 p-3 text-[13px] text-[#d91515]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Record name */}
        <div>
          <label className="mb-1 block text-[13px] font-bold">
            Record name
          </label>
          <div className="flex flex-col items-stretch sm:flex-row">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={editingRecord?.is_default}
              placeholder="www (leave blank for root apex)"
              className="aws-input flex-1 rounded-b-none font-mono sm:rounded-b-[4px] sm:rounded-r-none"
            />
            <span
              className="inline-flex items-center truncate rounded-b-[4px] border border-t-0 px-3 py-1.5 font-mono text-[13px] sm:max-w-[45%] sm:rounded-b-none sm:rounded-r-[4px] sm:border-l-0 sm:border-t"
              style={{
                borderColor: "var(--aws-border-strong)",
                backgroundColor: "var(--aws-code-bg)",
                color: "var(--aws-text-secondary)",
              }}
              title={`.${zoneName}`}
            >
              .{zoneName}
            </span>
          </div>
        </div>

        {/* Record type + Alias toggle */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[13px] font-bold">
              Record type
            </label>
            <select
              value={recordType}
              disabled={editingRecord?.is_default}
              onChange={(e) => setRecordType(e.target.value as RecordType)}
              className="aws-input w-full font-mono"
            >
              {availableTypes.map((t) => (
                <option key={t} value={t}>
                  {t} — {TYPE_HINTS[t].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label
              className="flex cursor-pointer items-center justify-between rounded-[4px] border px-3 py-2"
              style={{ borderColor: "var(--aws-border)" }}
            >
              <div>
                <div className="text-[13px] font-bold">Alias</div>
                <div
                  className="text-[11px]"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Route traffic to an AWS resource
                </div>
              </div>
              <input
                type="checkbox"
                checked={isAlias}
                disabled={editingRecord?.is_default}
                onChange={(e) => setIsAlias(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
            </label>
          </div>
        </div>

        {/* Value or Alias Target */}
        {isAlias ? (
          <div className="space-y-3 rounded border p-3.5" style={{ borderColor: "var(--aws-border)" }}>
            <div>
              <label className="mb-1 block text-[13px] font-bold">
                Route traffic to (Alias target)
              </label>
              <input
                type="text"
                required
                value={aliasTarget}
                onChange={(e) => setAliasTarget(e.target.value)}
                placeholder="d111111abcdef8.cloudfront.net"
                className="aws-input w-full font-mono"
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className="text-[11px]"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  AWS endpoint presets:
                </span>
                {ALIAS_TARGET_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setAliasTarget(preset.target)}
                    className="rounded border px-2 py-0.5 text-[11px] hover:bg-black/5"
                    style={{
                      borderColor:
                        aliasTarget === preset.target
                          ? "var(--aws-blue)"
                          : "var(--aws-border)",
                      color:
                        aliasTarget === preset.target
                          ? "var(--aws-blue)"
                          : "var(--aws-text-muted)",
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={evaluateHealth}
                onChange={(e) => setEvaluateHealth(e.target.checked)}
                className="h-4 w-4 accent-[#0972d3]"
              />
              <span>Evaluate target health</span>
            </label>
          </div>
        ) : (
          <div>
            <label className="mb-1 block text-[13px] font-bold">Value</label>
            <p
              className="mb-1.5 text-[12px]"
              style={{ color: "var(--aws-text-muted)" }}
            >
              {hint.example}
            </p>
            <textarea
              rows={4}
              required
              value={valuesText}
              onChange={(e) => setValuesText(e.target.value)}
              placeholder={hint.placeholder}
              className="aws-input w-full font-mono text-[13px]"
            />
          </div>
        )}

        {/* TTL & Routing policy */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[13px] font-bold">
              TTL (seconds)
            </label>
            <input
              type="number"
              min={0}
              max={2147483647}
              required
              value={ttl}
              onChange={(e) => setTtl(Number(e.target.value))}
              className="aws-input w-full font-mono"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {TTL_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setTtl(p.value)}
                  className="rounded border px-2 py-0.5 text-[11px] hover:bg-black/5"
                  style={{
                    borderColor:
                      ttl === p.value
                        ? "var(--aws-blue)"
                        : "var(--aws-border)",
                    color:
                      ttl === p.value
                        ? "var(--aws-blue)"
                        : "var(--aws-text-muted)",
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-bold">
              Routing policy
            </label>
            <select
              value={routingPolicy}
              onChange={(e) =>
                setRoutingPolicy(e.target.value as RoutingPolicy)
              }
              className="aws-input w-full"
            >
              {ROUTING_POLICIES.map((rp) => (
                <option key={rp} value={rp}>
                  {rp}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
