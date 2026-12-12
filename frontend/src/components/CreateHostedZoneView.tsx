"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Globe, Lock, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useNotifications } from "@/context/NotificationContext";
import type { ZoneType } from "@/types/route53";

export function CreateHostedZoneView() {
  const router = useRouter();
  const { notify } = useNotifications();

  const [domainName, setDomainName] = useState("");
  const [description, setDescription] = useState("");
  const [zoneType, setZoneType] = useState<ZoneType>("public");
  const [vpcId, setVpcId] = useState("vpc-0a1b2c3d4e5f67890");
  const [vpcRegion, setVpcRegion] = useState("us-east-1");
  const [tags, setTags] = useState<Array<{ key: string; value: string }>>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const addTag = () => setTags((prev) => [...prev, { key: "", value: "" }]);
  const removeTag = (idx: number) =>
    setTags((prev) => prev.filter((_, i) => i !== idx));
  const updateTag = (idx: number, field: "key" | "value", val: string) =>
    setTags((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, [field]: val } : t))
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const tagMap: Record<string, string> = {};
      for (const t of tags) {
        if (t.key.trim()) {
          tagMap[t.key.trim()] = t.value.trim();
        }
      }
      const created = await api.createZone({
        name: domainName,
        description,
        zone_type: zoneType,
        vpc_id: zoneType === "private" ? vpcId : "",
        vpc_region: zoneType === "private" ? vpcRegion : "",
        tags: tagMap,
      });
      notify(
        "success",
        `Hosted zone "${created.name}" was successfully created`,
        `Assigned hosted zone ID ${created.id} with 4 authoritative AWS Route 53 name servers.`
      );
      router.push(`/hosted-zones/${created.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to create hosted zone."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-[24px] font-bold leading-8">Create hosted zone</h1>
        <p
          className="mt-1 text-[14px]"
          style={{ color: "var(--aws-text-muted)" }}
        >
          A hosted zone is a collection of records that can be managed together,
          belonging to a single parent domain name.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded border border-[#d91515] bg-[#d91515]/10 p-3 text-[13px] text-[#d91515]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hosted zone configuration */}
      <div className="aws-card p-6 space-y-5">
        <h2 className="border-b pb-3 text-[18px] font-bold" style={{ borderColor: "var(--aws-border)" }}>
          Hosted zone configuration
        </h2>

        <div>
          <label className="mb-1 block text-[14px] font-bold">
            Domain name
          </label>
          <p
            className="mb-2 text-[12px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Enter the name of the domain that you want to route traffic for
            (for example, <span className="font-mono">example.com</span>).
          </p>
          <input
            type="text"
            required
            value={domainName}
            onChange={(e) => setDomainName(e.target.value)}
            placeholder="example.com"
            className="aws-input w-full max-w-lg font-mono"
          />
        </div>

        <div>
          <label className="mb-1 block text-[14px] font-bold">
            Description - <span className="font-normal italic">optional</span>
          </label>
          <textarea
            rows={3}
            maxLength={256}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description for this hosted zone"
            className="aws-input w-full max-w-lg"
          />
          <p
            className="mt-1 text-[11px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Up to 256 characters.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-[14px] font-bold">Type</label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-[6px] border p-4 transition-colors ${
                zoneType === "public" ? "ring-1 ring-[#0972d3]" : ""
              }`}
              style={{
                borderColor:
                  zoneType === "public"
                    ? "var(--aws-blue)"
                    : "var(--aws-border)",
                backgroundColor:
                  zoneType === "public"
                    ? "var(--aws-row-selected)"
                    : undefined,
              }}
            >
              <input
                type="radio"
                name="zoneType"
                value="public"
                checked={zoneType === "public"}
                onChange={() => setZoneType("public")}
                className="mt-1 accent-[#0972d3]"
              />
              <div>
                <div className="flex items-center gap-1.5 font-bold">
                  <Globe className="h-4 w-4 text-[#037f0c]" />
                  Public hosted zone
                </div>
                <p
                  className="mt-1 text-[12px]"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Routes traffic on the internet.
                </p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-[6px] border p-4 transition-colors ${
                zoneType === "private" ? "ring-1 ring-[#0972d3]" : ""
              }`}
              style={{
                borderColor:
                  zoneType === "private"
                    ? "var(--aws-blue)"
                    : "var(--aws-border)",
                backgroundColor:
                  zoneType === "private"
                    ? "var(--aws-row-selected)"
                    : undefined,
              }}
            >
              <input
                type="radio"
                name="zoneType"
                value="private"
                checked={zoneType === "private"}
                onChange={() => setZoneType("private")}
                className="mt-1 accent-[#0972d3]"
              />
              <div>
                <div className="flex items-center gap-1.5 font-bold">
                  <Lock className="h-4 w-4 text-[#8c4fff]" />
                  Private hosted zone
                </div>
                <p
                  className="mt-1 text-[12px]"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  Routes traffic within one or more Amazon VPCs.
                </p>
              </div>
            </label>
          </div>
        </div>

        {zoneType === "private" && (
          <div
            className="rounded-[6px] border p-4 space-y-3"
            style={{ borderColor: "var(--aws-border)" }}
          >
            <h3 className="text-[14px] font-bold">VPCs to associate with the hosted zone</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13px] font-bold">Region</label>
                <select
                  value={vpcRegion}
                  onChange={(e) => setVpcRegion(e.target.value)}
                  className="aws-input w-full"
                >
                  <option value="us-east-1">US East (N. Virginia) us-east-1</option>
                  <option value="us-east-2">US East (Ohio) us-east-2</option>
                  <option value="us-west-2">US West (Oregon) us-west-2</option>
                  <option value="eu-west-1">Europe (Ireland) eu-west-1</option>
                  <option value="ap-south-1">Asia Pacific (Mumbai) ap-south-1</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-bold">VPC ID</label>
                <input
                  type="text"
                  required
                  value={vpcId}
                  onChange={(e) => setVpcId(e.target.value)}
                  placeholder="vpc-0a1b2c3d4e5f67890"
                  className="aws-input w-full font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tags Section */}
      <div className="aws-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-bold">
              Tags - <span className="text-[14px] font-normal italic">optional</span>
            </h2>
            <p
              className="text-[12px]"
              style={{ color: "var(--aws-text-muted)" }}
            >
              A tag is a label that you assign to an AWS resource.
            </p>
          </div>
          <button type="button" onClick={addTag} className="aws-btn-secondary">
            <Plus className="h-4 w-4" />
            Add tag
          </button>
        </div>

        {tags.length > 0 && (
          <div className="space-y-2 pt-2">
            {tags.map((tag, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 sm:flex sm:items-center"
              >
                <input
                  type="text"
                  placeholder="Key (e.g., Environment)"
                  value={tag.key}
                  onChange={(e) => updateTag(idx, "key", e.target.value)}
                  className="aws-input flex-1"
                />
                <input
                  type="text"
                  placeholder="Value (e.g., Production)"
                  value={tag.value}
                  onChange={(e) => updateTag(idx, "value", e.target.value)}
                  className="aws-input flex-1"
                />
                <button
                  type="button"
                  onClick={() => removeTag(idx)}
                  className="aws-btn-secondary w-fit px-2.5 text-[#d91515]"
                  aria-label="Remove tag"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Form Footer Buttons */}
      <div className="flex items-center justify-end gap-3">
        <Link href="/hosted-zones" className="aws-btn-secondary">
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="aws-btn-orange"
        >
          {submitting ? "Creating hosted zone..." : "Create hosted zone"}
        </button>
      </div>
    </form>
  );
}
