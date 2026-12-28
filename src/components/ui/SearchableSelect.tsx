"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SearchableSelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  allowAll?: boolean;
  allValue?: string;
  allLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  sortAsc?: boolean;
  icon?: React.ReactNode;
  className?: string;
  buttonClassName?: string;
}

export default function SearchableSelect({
  value,
  onChange,
  options,
  allowAll = true,
  allValue = "all",
  allLabel = "All",
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  emptyMessage = "No matching items found.",
  disabled = false,
  sortAsc = true,
  icon,
  className = "",
  buttonClassName = "",
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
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

  const orderedOptions = useMemo(() => {
    if (!sortAsc) return options;
    return [...options].sort((a, b) =>
      a.label.localeCompare(b.label, undefined, {
        sensitivity: "base",
        numeric: true,
      })
    );
  }, [options, sortAsc]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orderedOptions;
    return orderedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  }, [orderedOptions, search]);

  const selectedOption = useMemo(() => {
    if (allowAll && value === allValue) return undefined;
    return orderedOptions.find((o) => o.value === value);
  }, [allowAll, allValue, value, orderedOptions]);

  const displayLabel =
    allowAll && value === allValue
      ? allLabel
      : selectedOption?.label ?? placeholder;

  const isPlaceholder = !(allowAll && value === allValue) && !selectedOption;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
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
          {icon}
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
                placeholder={searchPlaceholder}
                className="h-8 pl-8 pr-7 py-1 rounded-lg text-[13px] focus:ring-0 focus:border-[#1E3A8A]"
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
                allLabel.toLowerCase().includes(search.trim().toLowerCase())) && (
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
                  <span className="truncate">{allLabel}</span>
                  {value === allValue && (
                    <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
                  )}
                </button>
              )}

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-3 text-[12px] text-[#71809A] text-center">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors ${
                      isSelected
                        ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                        : "text-[#17243B] hover:bg-[#F3F6FB]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="text-[11px] text-[#71809A] truncate">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>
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
