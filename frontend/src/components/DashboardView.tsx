"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Clock,
  Database,
  Globe,
  Lock,
  Plus,
  Route,
  Server,
  Shield,
} from "lucide-react";
import { api } from "@/lib/api";
import type { DashboardSummary } from "@/types/route53";

export function DashboardView() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboard()
      .then(setSummary)
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, []);

  const recordEntries = summary
    ? Object.entries(summary.records_by_type).sort((a, b) => b[1] - a[1])
    : [];
  const maxRecordCount = Math.max(1, ...recordEntries.map(([, c]) => c));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold leading-8">
            Route 53 Dashboard
          </h1>
          <p
            className="mt-0.5 text-[14px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Overview of your DNS management resources, record distribution, and
            console activity
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/hosted-zones" className="aws-btn-secondary">
            View hosted zones
          </Link>
          <Link href="/hosted-zones/new" className="aws-btn-orange">
            <Plus className="h-4 w-4" />
            Create hosted zone
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="aws-card p-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[13px] font-bold"
              style={{ color: "var(--aws-text-muted)" }}
            >
              Hosted zones
            </span>
            <Globe className="h-5 w-5 text-[#0972d3]" />
          </div>
          <div className="mt-2 text-[30px] font-extrabold">
            {loading ? "—" : summary?.total_hosted_zones ?? 0}
          </div>
          <Link
            href="/hosted-zones"
            className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold hover:underline"
            style={{ color: "var(--aws-blue)" }}
          >
            Manage hosted zones
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="aws-card p-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[13px] font-bold"
              style={{ color: "var(--aws-text-muted)" }}
            >
              Public / Private zones
            </span>
            <Lock className="h-5 w-5 text-[#ec7211]" />
          </div>
          <div className="mt-2 text-[30px] font-extrabold">
            {loading
              ? "—"
              : `${summary?.public_hosted_zones ?? 0} / ${
                  summary?.private_hosted_zones ?? 0
                }`}
          </div>
          <div
            className="mt-2 text-[12px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Internet-facing &amp; VPC private DNS
          </div>
        </div>

        <div className="aws-card p-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[13px] font-bold"
              style={{ color: "var(--aws-text-muted)" }}
            >
              Total DNS records
            </span>
            <Database className="h-5 w-5 text-[#037f0c]" />
          </div>
          <div className="mt-2 text-[30px] font-extrabold">
            {loading ? "—" : summary?.total_records ?? 0}
          </div>
          <div
            className="mt-2 text-[12px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Persisted in SQLite across all zones
          </div>
        </div>

        <div className="aws-card p-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[13px] font-bold"
              style={{ color: "var(--aws-text-muted)" }}
            >
              Health checks (Mock)
            </span>
            <Activity className="h-5 w-5 text-[#8c4fff]" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[22px] font-extrabold">Coming Soon</span>
          </div>
          <Link
            href="/health-checks"
            className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold hover:underline"
            style={{ color: "var(--aws-blue)" }}
          >
            View preview
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Record Distribution + Recent Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="aws-card p-5 lg:col-span-6">
          <h2 className="text-[16px] font-bold">DNS Records by Type</h2>
          <p
            className="mb-4 text-[12px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Live distribution across your hosted zones
          </p>
          {recordEntries.length === 0 ? (
            <p
              className="py-6 text-center text-[13px]"
              style={{ color: "var(--aws-text-muted)" }}
            >
              No DNS records created yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recordEntries.map(([rtype, count]) => (
                <div key={rtype} className="space-y-1">
                  <div className="flex justify-between text-[12px]">
                    <span className="font-mono font-bold">{rtype}</span>
                    <span style={{ color: "var(--aws-text-muted)" }}>
                      {count} record{count === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--aws-bg-badge)" }}
                  >
                    <div
                      className="h-full rounded-full bg-[#0972d3]"
                      style={{
                        width: `${Math.max(
                          6,
                          Math.round((count / maxRecordCount) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="aws-card p-5 lg:col-span-6">
          <h2 className="text-[16px] font-bold">Recent Console Activity</h2>
          <p
            className="mb-4 text-[12px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            Latest zone and record changes persisted in SQLite
          </p>
          {!summary || summary.recent_activity.length === 0 ? (
            <p
              className="py-6 text-center text-[13px]"
              style={{ color: "var(--aws-text-muted)" }}
            >
              No activity recorded yet.
            </p>
          ) : (
            <div
              className="max-h-72 divide-y overflow-y-auto"
              style={{ borderColor: "var(--aws-border)" }}
            >
              {summary.recent_activity.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 py-2.5 text-[13px]"
                  style={{ borderColor: "var(--aws-border)" }}
                >
                  <div>
                    <div className="font-semibold">{act.summary}</div>
                    <div
                      className="mt-0.5 font-mono text-[11px]"
                      style={{ color: "var(--aws-text-muted)" }}
                    >
                      {act.action} · {act.resource_type}
                    </div>
                  </div>
                  <span
                    className="shrink-0 text-[11px]"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    {new Date(act.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mocked Route 53 Services Preview */}
      <div className="aws-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold leading-6">
            Additional Route 53 Capabilities (Coming Soon)
          </h2>
          <span
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-medium"
            style={{
              borderColor: "var(--aws-border)",
              backgroundColor: "var(--aws-bg-badge)",
              color: "var(--aws-text-muted)",
            }}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            Mocked placeholder sections
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Traffic Policies",
              href: "/traffic-policies",
              icon: Route,
              desc: "Visual routing trees with weighted, latency, and failover rules.",
            },
            {
              title: "Health Checks",
              href: "/health-checks",
              icon: Activity,
              desc: "HTTP/HTTPS/TCP endpoint health monitoring and CloudWatch alarms.",
            },
            {
              title: "Resolver",
              href: "/resolver",
              icon: Server,
              desc: "Hybrid DNS forwarding rules and VPC inbound/outbound endpoints.",
            },
            {
              title: "Profiles",
              href: "/profiles",
              icon: Shield,
              desc: "Share Route 53 Resolver rules and DNS firewall configs across VPCs.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="rounded border p-4 transition-colors hover:border-[#0972d3]"
                style={{ borderColor: "var(--aws-border)" }}
              >
                <div className="flex items-center gap-2 font-bold">
                  <Icon className="h-4 w-4 text-[#0972d3]" />
                  <span>{card.title}</span>
                </div>
                <p
                  className="mt-1.5 text-[12px]"
                  style={{ color: "var(--aws-text-muted)" }}
                >
                  {card.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
