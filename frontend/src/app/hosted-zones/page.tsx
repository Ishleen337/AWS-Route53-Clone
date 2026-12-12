"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { HostedZonesView } from "@/components/HostedZonesView";

export default function HostedZonesPage() {
  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Hosted zones" },
      ]}
    >
      <HostedZonesView />
    </AuthGuard>
  );
}
