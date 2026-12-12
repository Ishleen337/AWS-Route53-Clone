"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { ComingSoonView } from "@/components/ComingSoonView";

export default function HealthChecksPage() {
  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Health checks" },
      ]}
    >
      <ComingSoonView
        title="Health checks"
        subtitle="Monitor the health and performance of your web applications and endpoints"
        description="Health Checks is a mocked placeholder section in this Route 53 clone. In AWS Route 53, health checks continuously probe HTTP, HTTPS, or TCP endpoints from global checkers and trigger automatic DNS failover."
        highlights={[
          "HTTP, HTTPS, and TCP endpoint health probes",
          "Calculated health checks & CloudWatch alarm integration",
          "Automated DNS failover routing triggers",
        ]}
      />
    </AuthGuard>
  );
}
