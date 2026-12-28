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
  return (
    <span className="inline-flex items-center text-[13.5px] font-normal text-[#334155] whitespace-nowrap">
      {label ?? status}
    </span>
  );
}

export function PlatformBadge({ platform }: { platform: Platform }) {
  return (
    <span className="inline-flex items-center text-[13.5px] font-normal text-[#334155] whitespace-nowrap">
      {platform}
    </span>
  );
}

export function AppBadge({ app, label }: { app: AppTarget; label?: string }) {
  return (
    <span className="inline-flex items-center text-[13.5px] font-normal text-[#334155] whitespace-nowrap">
      {label ?? app}
    </span>
  );
}

export default Badge;
