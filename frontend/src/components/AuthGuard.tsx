"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { LoginView } from "@/components/LoginView";
import {
  AwsConsoleShell,
  type BreadcrumbItem,
} from "@/components/AwsConsoleShell";

export function AuthGuard({
  breadcrumbs,
  children,
}: {
  breadcrumbs: BreadcrumbItem[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "var(--aws-bg-page)" }}
      >
        <div className="aws-card px-6 py-4 text-[14px] font-semibold">
          Loading Amazon Route 53 Console...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  return <AwsConsoleShell breadcrumbs={breadcrumbs}>{children}</AwsConsoleShell>;
}
