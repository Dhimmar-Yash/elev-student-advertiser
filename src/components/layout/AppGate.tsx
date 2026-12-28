"use client";

import React, { useEffect } from "react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { AppShell } from "@/components/layout/AppShell";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ToastContainer } from "@/components/ui/Toast";
import { Skeleton } from "@/components/ui/Skeleton";

export function AppGate({ children }: { children: React.ReactNode }) {
  const { auth, state, hydrated } = useCRMStore();

  // Keep server session cookie & API store synced after hydration/changes
  useEffect(() => {
    if (!hydrated || !auth.isAuthenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!data?.session) {
          await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: auth.adminEmail,
              password: auth.password,
            }),
          });
        }
        await fetch("/api/crm-sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaigns: state.campaigns,
            ads: state.ads,
            targetGroups: state.targetGroups,
            trackingLinks: state.trackingLinks,
            adminPassword: auth.password,
          }),
        });
      } catch {
        // ignore background sync failure
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    hydrated,
    auth.isAuthenticated,
    auth.adminEmail,
    auth.password,
    state.campaigns,
    state.ads,
    state.targetGroups,
    state.trackingLinks,
  ]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F3F6FB] flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4 bg-white border border-[#E2E8F1] rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <Skeleton className="h-24 w-full" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {!auth.isAuthenticated ? (
        <AuthScreen />
      ) : (
        <AppShell>{children}</AppShell>
      )}
      <ToastContainer />
    </>
  );
}
