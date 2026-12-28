"use client";

import React from "react";
import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
  iconColorClass?: string;
  compact?: boolean;
}

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconColorClass = "bg-[#EFF6FF] text-[#2563EB]",
  compact = false,
}: StatCardProps) {
  return (
    <Card
      className={
        compact
          ? "px-3.5 py-2.5 flex flex-col justify-between gap-1"
          : "px-4 py-3.5 flex flex-col justify-between gap-2"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[#52627A] leading-snug">
          {label}
        </span>
        {Icon && (
          <div
            className={`${compact ? "p-1" : "p-1.5"} rounded-lg shrink-0 ${iconColorClass}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div>
        <div
          className={
            compact
              ? "text-[20px] sm:text-[22px] font-normal text-[#17243B] tracking-tight leading-tight"
              : "text-[22px] sm:text-[24px] font-normal text-[#17243B] tracking-tight leading-tight"
          }
        >
          {value}
        </div>
        {subtext && (
          <div className="text-[12px] font-medium text-[#52627A] mt-1">
            {subtext}
          </div>
        )}
      </div>
    </Card>
  );
}
