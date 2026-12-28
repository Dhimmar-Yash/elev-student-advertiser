"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  showSummary?: boolean;
}

function getPaginationPages(
  current: number,
  totalPages: number
): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, "...", totalPages];
  }
  if (current >= totalPages - 3) {
    return [
      1,
      "...",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [1, "...", current - 1, current, current + 1, "...", totalPages];
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
}: PaginationProps) {
  const { t, lang } = useCRMStore();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pages = getPaginationPages(safePage, totalPages);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#F1F5F9] text-[13px] text-[#64748B]">
      <div>
        {onPageSizeChange && (
          <Select
            value={String(pageSize)}
            onValueChange={(val) => onPageSizeChange(Number(val))}
          >
            <SelectTrigger
              aria-label={lang === "no" ? "Rader per side" : "Rows per page"}
              className="h-8 w-[74px] px-2.5 pr-7 py-0 text-[13px] text-[#334155] rounded-lg border-[#E2E8F1] bg-white"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((opt) => (
                <SelectItem key={opt} value={String(opt)}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <nav
        aria-label="Pagination"
        className="flex items-center gap-1.5 select-none"
      >
        <button
          type="button"
          aria-label={t.common.prev}
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#334155] hover:bg-[#F3F6FB] disabled:text-[#CBD5E1] disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.map((item, idx) =>
          item === "..." ? (
            <span
              key={`ellipsis-${idx}`}
              className="inline-flex items-center justify-center min-w-[24px] h-8 text-[13px] text-[#64748B]"
            >
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === safePage ? "page" : undefined}
              onClick={() => onPageChange(item)}
              className={[
                "inline-flex items-center justify-center min-w-[34px] h-[34px] px-2.5 rounded-lg text-[13px] transition-colors",
                item === safePage
                  ? "bg-[#2563EB] text-white font-medium shadow-sm"
                  : "bg-[#F3F6FB] text-[#334155] font-normal hover:bg-[#E7EDF7]",
              ].join(" ")}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          aria-label={t.common.next}
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#334155] hover:bg-[#F3F6FB] disabled:text-[#CBD5E1] disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </nav>
    </div>
  );
}
