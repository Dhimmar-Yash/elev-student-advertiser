"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { AppTarget, Platform } from "@/types/crm";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "active"
  | "planned"
  | "paused"
  | "draft"
  | "completed"
  | "pendingApproval"
  | "pill";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  status?: string;
  children: React.ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-[#eaf0fa] text-[#536987] border border-transparent",
  secondary: "bg-slate-100 text-[#26364D] border border-slate-300",
  destructive: "bg-red-50 text-red-800 border border-red-200",
  outline: "bg-transparent text-[#17243B] border border-[#CBD5E1]",
  active: "bg-[#dcfce7] text-[#166534] border border-transparent",
  planned: "bg-[#dbeafe] text-[#1d4ed8] border border-transparent",
  paused: "bg-[#fef3c7] text-[#92400e] border border-transparent",
  draft: "bg-[#eef2f7] text-[#475569] border border-transparent",
  completed: "bg-[#ede9fe] text-[#6d28d9] border border-transparent",
  pendingApproval: "bg-[#ffedd5] text-[#9a3412] border border-transparent",
  pill: "bg-brand-pill-bg text-brand-pill-text font-normal px-[10px] py-[5px] text-[12px] rounded-[99px] border border-transparent",
};

export function resolveStatusBadgeVariant(status?: string): BadgeVariant {
  switch (status) {
    case "Aktiv":
    case "Active":
      return "active";
    case "Planlagt":
    case "Scheduled":
      return "planned";
    case "Pauset":
    case "Paused":
      return "paused";
    case "Utkast":
    case "Draft":
      return "draft";
    case "Fullført":
    case "Completed":
      return "completed";
    case "Til godkjenning":
    case "Til-godkjenning":
    case "Pending approval":
      return "pendingApproval";
    default:
      return "default";
  }
}

export function Badge({
  variant,
  status,
  className = "",
  children,
  ...props
}: BadgeProps) {
  const resolvedVariant = variant ?? resolveStatusBadgeVariant(status);
  const baseClass =
    resolvedVariant === "pill"
      ? "inline-flex items-center whitespace-nowrap"
      : "inline-flex items-center whitespace-nowrap px-[9px] py-[5px] rounded-[30px] text-[11px] font-bold leading-none";

  return (
    <span
      className={cn(baseClass, variantClasses[resolvedVariant], className)}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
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
      {label ?? status}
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

export function AppBadge({ app, label }: { app: AppTarget; label?: string }) {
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
      {label ?? app}
    </span>
  );
}

export default Badge;
