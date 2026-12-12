"use client";

import { AuthGuard } from "@/components/AuthGuard";
import { DashboardView } from "@/components/DashboardView";

export default function DashboardPage() {
  return (
    <AuthGuard
      breadcrumbs={[
        { label: "Route 53", href: "/dashboard" },
        { label: "Dashboard" },
      ]}
    >
      <DashboardView />
    </AuthGuard>
  );
}
