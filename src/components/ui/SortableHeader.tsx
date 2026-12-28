"use client";

import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { SortConfig } from "@/hooks/useTableSort";

interface SortableHeaderProps<K extends string> {
  label: string;
  sortKey: K;
  sortConfig: SortConfig<K>;
  onSort: (key: K) => void;
  align?: "left" | "right";
  className?: string;
}

export function SortableHeader<K extends string>({
  label,
  sortKey,
  sortConfig,
  onSort,
  align = "left",
  className = "",
}: SortableHeaderProps<K>) {
  const isActive = sortConfig.key === sortKey && sortConfig.direction !== null;
  const direction = isActive ? sortConfig.direction : null;

  return (
    <th
      aria-sort={
        direction === "asc"
          ? "ascending"
          : direction === "desc"
          ? "descending"
          : "none"
      }
      className={`crm-th ${
        align === "right" ? "text-right" : "text-left"
      } ${isActive ? "!bg-[#DCE9FE]" : ""} ${className}`}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`group inline-flex items-center gap-1.5 cursor-pointer select-none font-semibold text-[13px] leading-none transition-colors ${
          align === "right" ? "justify-end w-full" : ""
        } ${
          isActive
            ? "text-[#1D4ED8]"
            : "text-[#1E3A5F] hover:text-[#2563EB]"
        }`}
      >
        <span>{label}</span>
        {direction === "asc" ? (
          <ArrowUp className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
        ) : direction === "desc" ? (
          <ArrowDown className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
        ) : (
          <ArrowUpDown className="w-3.5 h-3.5 text-[#71809A] group-hover:text-[#2563EB] shrink-0 transition-colors" />
        )}
      </button>
    </th>
  );
}

interface SortPillButtonProps<K extends string> {
  label: string;
  sortKey: K;
  sortConfig: SortConfig<K>;
  onSort: (key: K) => void;
}

export function SortPillButton<K extends string>({
  label,
  sortKey,
  sortConfig,
  onSort,
}: SortPillButtonProps<K>) {
  const isActive = sortConfig.key === sortKey && sortConfig.direction !== null;
  const direction = isActive ? sortConfig.direction : null;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-semibold cursor-pointer select-none transition-colors ${
        isActive
          ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]"
          : "bg-white border-[#CBD5E1] text-[#26364D] hover:border-[#2563EB] hover:text-[#2563EB]"
      }`}
    >
      <span>{label}</span>
      {direction === "asc" ? (
        <ArrowUp className="w-3.5 h-3.5 shrink-0" />
      ) : direction === "desc" ? (
        <ArrowDown className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <ArrowUpDown className="w-3.5 h-3.5 text-[#71809A] shrink-0" />
      )}
    </button>
  );
}
