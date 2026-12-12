"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LoginView } from "@/components/LoginView";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/hosted-zones");
    }
  }, [loading, user, router]);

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

  return null;
}
