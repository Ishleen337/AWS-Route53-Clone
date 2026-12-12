"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { ComingSoonView } from "@/components/ComingSoonView";

export default function TrafficPoliciesPage() {
  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Traffic policies" },
      ]}
    >
      <ComingSoonView
        title="Traffic policies"
        subtitle="Manage complex routing configurations with visual traffic flow"
        description="Traffic Policies is a mocked placeholder section in this Route 53 clone. In AWS Route 53, Traffic Flow lets you compose weighted, latency-based, geolocation, and failover routing trees and apply policy versions across hosted zones."
        highlights={[
          "Visual drag-and-drop routing policy builder",
          "Policy versioning and rollback management",
          "One-click attachment to Hosted Zone DNS records",
        ]}
      />
    </AuthGuard>
  );
}
