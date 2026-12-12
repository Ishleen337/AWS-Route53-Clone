"use client";

import { use, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { HostedZoneDetailView } from "@/components/HostedZoneDetailView";
import type { HostedZone } from "@/types/route53";

export default function HostedZoneDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [zoneName, setZoneName] = useState<string>(id);

  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Hosted zones", href: "/hosted-zones" },
        { label: zoneName },
      ]}
    >
      <HostedZoneDetailView
        zoneId={id}
        onZoneLoaded={(z: HostedZone) => setZoneName(z.name)}
      />
    </AuthGuard>
  );
}
