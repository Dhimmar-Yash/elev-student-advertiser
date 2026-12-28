"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCRM } from "@/context/CRMContext";

export default function RootPage() {
  const router = useRouter();
  const { auth, hydrated } = useCRM();

  useEffect(() => {
    if (hydrated && auth.isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [hydrated, auth.isAuthenticated, router]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-4 border-[#2563EB]/20 border-t-[#2563EB] animate-spin" />
    </div>
  );
}
