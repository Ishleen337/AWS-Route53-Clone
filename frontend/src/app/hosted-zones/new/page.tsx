"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { CreateHostedZoneView } from "@/components/CreateHostedZoneView";

export default function CreateHostedZonePage() {
  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Hosted zones", href: "/hosted-zones" },
        { label: "Create hosted zone" },
      ]}
    >
      <CreateHostedZoneView />
    </AuthGuard>
  );
}
