"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { ComingSoonView } from "@/components/ComingSoonView";

export default function ResolverPage() {
  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Resolver" },
      ]}
    >
      <ComingSoonView
        title="Route 53 Resolver"
        subtitle="Configure inbound/outbound endpoints, forwarding rules, and DNS query logging"
        description="Route 53 Resolver is a mocked placeholder section in this Route 53 clone. In AWS Route 53, Resolver enables hybrid cloud DNS resolution between Amazon VPCs and on-premises networks."
        highlights={[
          "Inbound and Outbound VPC Resolver endpoints",
          "Conditional DNS forwarding rules across accounts",
          "DNS Firewall domain lists & VPC query logging",
        ]}
      />
    </AuthGuard>
  );
}
