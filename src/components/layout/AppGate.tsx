"use client";

import React from "react";
import { useCRM } from "@/context/CRMContext";
import { AdminShell } from "@/components/layout/AdminShell";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ToastContainer } from "@/components/ui/Toast";
import { Skeleton } from "@/components/ui/skeleton";

export function AppGate({ children }: { children: React.ReactNode }) {
  const { auth, hydrated } = useCRM();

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
        <AdminShell>{children}</AdminShell>
      )}
      <ToastContainer />
    </>
  );
}
