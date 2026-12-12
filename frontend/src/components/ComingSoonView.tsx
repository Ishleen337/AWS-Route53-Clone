"use client";

import Link from "next/link";
import { ArrowRight, Clock, Info } from "lucide-react";

interface ComingSoonViewProps {
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

export function ComingSoonView({
  title,
  subtitle,
  description,
  highlights,
}: ComingSoonViewProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[24px] font-bold leading-8">{title}</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0972d3]/15 px-3 py-0.5 text-[12px] font-bold text-[#0972d3]">
              <Clock className="h-3.5 w-3.5" />
              Coming Soon
            </span>
          </div>
          <p
            className="mt-1 text-[14px]"
            style={{ color: "var(--aws-text-muted)" }}
          >
            {subtitle}
          </p>
        </div>

        <Link href="/hosted-zones" className="aws-btn-primary">
          Go to Hosted zones
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="aws-card p-6">
        <div
          className="mb-4 flex items-start gap-3 rounded-[6px] border p-4"
          style={{
            borderColor: "var(--aws-blue)",
            backgroundColor: "var(--aws-row-selected)",
          }}
        >
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0972d3]" />
          <div className="text-[14px]">
            <div className="font-bold">Mocked Route 53 Section</div>
            <p
              className="mt-1 text-[13px]"
              style={{ color: "var(--aws-text-secondary)" }}
            >
              {description}
            </p>
          </div>
        </div>

        <h2 className="mb-3 text-[16px] font-bold">Planned capabilities</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {highlights.map((item) => (
            <div
              key={item}
              className="rounded border p-4 text-[13px]"
              style={{
                borderColor: "var(--aws-border)",
                backgroundColor: "var(--aws-bg-page)",
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
