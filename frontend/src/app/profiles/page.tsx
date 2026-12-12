"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { ComingSoonView } from "@/components/ComingSoonView";

export default function ProfilesPage() {
  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Profiles" },
      ]}
    >
      <ComingSoonView
        title="Route 53 Profiles"
        subtitle="Define standard DNS settings and share them across multiple VPCs and accounts"
        description="Route 53 Profiles is a mocked placeholder section in this Route 53 clone. In AWS Route 53, Profiles let you bundle private hosted zones, Resolver rules, and DNS Firewall rule groups into reusable configurations."
        highlights={[
          "Bundle private hosted zones and Resolver rules",
          "Share profiles across AWS Organizations accounts",
          "Consistent DNS governance across VPCs",
        ]}
      />
    </AuthGuard>
  );
}
