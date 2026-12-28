"use client";

import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useCRM } from "@/context/CRMContext";
import { cn } from "@/lib/utils";
import { AppTarget, Platform } from "@/types/crm";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#2563EB] text-white",
        secondary: "border-slate-300 bg-slate-100 text-[#26364D]",
        destructive: "border-red-200 bg-red-50 text-red-800",
        outline: "border-[#CBD5E1] text-[#17243B]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useCRM();

  const labelMap: Record<string, string> = {
    Active: t.common.active,
    Paused: t.common.paused,
    Draft: t.common.draft,
    Scheduled: t.common.scheduled,
    Completed: t.common.completed,
  };

  const colorMap: Record<string, string> = {
    Active: "bg-emerald-50 text-emerald-800 border-emerald-300",
    Paused: "bg-amber-50 text-amber-800 border-amber-300",
    Draft: "bg-slate-100 text-[#26364D] border-slate-300",
    Scheduled: "bg-blue-50 text-blue-800 border-blue-300",
    Completed: "bg-purple-50 text-purple-800 border-purple-300",
  };

  const dotMap: Record<string, string> = {
    Active: "bg-emerald-600",
    Paused: "bg-amber-600",
    Draft: "bg-slate-500",
    Scheduled: "bg-blue-600",
    Completed: "bg-purple-600",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold border whitespace-nowrap ${
        colorMap[status] ?? "bg-slate-100 text-[#26364D] border-slate-300"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotMap[status] ?? "bg-slate-500"}`}
      />
      {labelMap[status] ?? status}
    </span>
  );
}

export function PlatformBadge({ platform }: { platform: Platform }) {
  const styleMap: Record<Platform, string> = {
    Instagram: "bg-pink-50 text-pink-800 border-pink-300",
    Facebook: "bg-blue-50 text-blue-800 border-blue-300",
    Snapchat: "bg-yellow-50 text-yellow-900 border-yellow-300",
    TikTok: "bg-[#17243B] text-white border-[#17243B]",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[12px] font-semibold border whitespace-nowrap ${
        styleMap[platform]
      }`}
    >
      {platform}
    </span>
  );
}

export function AppBadge({ app }: { app: AppTarget }) {
  const { t } = useCRM();
  const label =
    app === "Both Apps"
      ? t.common.bothApps
      : app === "Studentkalender"
      ? t.common.studentkalender
      : t.common.elevkalender;

  const style =
    app === "Studentkalender"
      ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]"
      : app === "Elevkalender"
      ? "bg-teal-50 text-teal-800 border-teal-300"
      : "bg-indigo-50 text-indigo-800 border-indigo-300";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold border whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
}
