"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, Users, X } from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import { TargetGroup } from "@/types/crm";

interface TargetGroupSearchSelectProps {
  value: string;
  onChange: (value: string) => void;
  targetGroups?: TargetGroup[];
  allowAll?: boolean;
  allValue?: string;
  allLabel?: string;
  placeholder?: string;
  showArea?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  buttonClassName?: string;
}

export default function TargetGroupSearchSelect({
  value,
  onChange,
  targetGroups,
  allowAll = false,
  allValue = "All",
  allLabel,
  placeholder,
  showArea = false,
  disabled = false,
  required = false,
  className = "",
  buttonClassName = "",
}: TargetGroupSearchSelectProps) {
  const { state, t } = useCRMStore();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setSearch("");
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
    }
  }, [open]);

  const sortedTargetGroups = useMemo(() => {
    const source = targetGroups ?? state.targetGroups;
    return [...source].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        sensitivity: "base",
        numeric: true,
      })
    );
  }, [targetGroups, state.targetGroups]);

  const selectedGroup = useMemo(() => {
    if (allowAll && value === allValue) return undefined;
    return sortedTargetGroups.find((tg) => tg.id === value);
  }, [allowAll, allValue, value, sortedTargetGroups]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedTargetGroups;
    return sortedTargetGroups.filter(
      (tg) =>
        tg.name.toLowerCase().includes(q) || tg.area.toLowerCase().includes(q)
    );
  }, [search, sortedTargetGroups]);

  const resolvedPlaceholder = placeholder ?? t.common.selectTargetGroup;
  const resolvedAllLabel = allLabel ?? t.common.allTargetGroups;

  const displayLabel =
    allowAll && value === allValue
      ? resolvedAllLabel
      : selectedGroup
      ? showArea
        ? `${selectedGroup.name} (${selectedGroup.area})`
        : selectedGroup.name
      : resolvedPlaceholder;

  const isPlaceholder = !(allowAll && value === allValue) && !selectedGroup;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {required && !allowAll && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={selectedGroup ? selectedGroup.id : ""}
          onChange={() => {}}
          className="sr-only"
        />
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`crm-input relative flex items-center text-left pl-3.5 pr-10 transition-colors focus:!ring-0 focus:!border-[#1E3A8A] ${
          open ? "!border-[#1E3A8A] !ring-0" : "hover:border-[#94A3B8]"
        } ${
          disabled
            ? "opacity-60 cursor-not-allowed bg-[#F8FAFC]"
            : "cursor-pointer"
        } ${buttonClassName}`}
      >
        <span
          className={`flex items-center gap-2 min-w-0 flex-1 ${
            isPlaceholder ? "text-[#71809A]" : "text-[#17243B] font-medium"
          }`}
        >
          <Users className="w-4 h-4 text-[#71809A] shrink-0" />
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 transition-transform ${
            open ? "rotate-180 text-[#1E3A8A]" : "text-[#52627A]"
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-[#E2E8F1] bg-white shadow-xl overflow-hidden min-w-[240px]">
          <div className="p-2 border-b border-[#E2E8F1] bg-[#F8FAFC]">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#71809A] absolute left-2.5 pointer-events-none" />
              <Input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.searchTargetGroups}
                className={cn(
                  "h-8 pl-8 pr-7 py-1 rounded-lg text-[13px] focus:ring-0 focus:border-[#1E3A8A]"
                )}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 text-[#71809A] hover:text-[#17243B]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto py-1">
            {allowAll &&
              (!search.trim() ||
                resolvedAllLabel
                  .toLowerCase()
                  .includes(search.trim().toLowerCase())) && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(allValue);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-left text-[13px] transition-colors ${
                    value === allValue
                      ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                      : "text-[#17243B] hover:bg-[#F3F6FB]"
                  }`}
                >
                  <span>{resolvedAllLabel}</span>
                  {value === allValue && (
                    <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
                  )}
                </button>
              )}

            {filteredGroups.length === 0 ? (
              <div className="px-3 py-3 text-[13px] text-[#71809A] text-center">
                {t.common.noTargetGroupsFound}
              </div>
            ) : (
              filteredGroups.map((tg) => {
                const isSelected = selectedGroup?.id === tg.id;
                const optionLabel = showArea
                  ? `${tg.name} (${tg.area})`
                  : tg.name;
                return (
                  <button
                    key={tg.id}
                    type="button"
                    onClick={() => {
                      onChange(tg.id);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors ${
                      isSelected
                        ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                        : "text-[#17243B] hover:bg-[#F3F6FB]"
                    }`}
                  >
                    <span className="truncate">{optionLabel}</span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
