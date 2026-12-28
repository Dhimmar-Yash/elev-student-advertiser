"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { AREAS, getAreaById } from "@/lib/areas";
import { useCRMStore } from "@/hooks/useCRMStore";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

interface BaseAreaSearchSelectProps {
  placeholder?: string;
  allLabel?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  buttonClassName?: string;
}

type AreaSearchSelectProps =
  | (BaseAreaSearchSelectProps & {
      allowAll?: false;
      value: number | null | undefined;
      onChange: (areaId: number, areaName: string) => void;
    })
  | (BaseAreaSearchSelectProps & {
      allowAll: true;
      value: number | "ALL";
      onChange: (value: number | "ALL", areaName: string) => void;
    });

export default function AreaSearchSelect(props: AreaSearchSelectProps) {
  const {
    allowAll = false,
    value,
    onChange,
    placeholder,
    allLabel,
    disabled = false,
    required = false,
    className = "",
    buttonClassName = "",
  } = props;

  const { t } = useCRMStore();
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

  const selectedArea = useMemo(() => {
    if (value === "ALL" || value === null || value === undefined) return undefined;
    return getAreaById(value);
  }, [value]);

  const sortedAreas = useMemo(
    () =>
      [...AREAS].sort((a, b) =>
        a.areaName.localeCompare(b.areaName, undefined, { sensitivity: "base" })
      ),
    []
  );

  const filteredAreas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedAreas;
    return sortedAreas.filter((area) =>
      area.areaName.toLowerCase().includes(q)
    );
  }, [search, sortedAreas]);

  const resolvedPlaceholder = placeholder ?? t.common.selectArea;
  const resolvedAllLabel = allLabel ?? t.common.allAreas;

  const displayLabel =
    allowAll && value === "ALL"
      ? resolvedAllLabel
      : selectedArea
      ? selectedArea.areaName
      : resolvedPlaceholder;

  const isPlaceholder = !(allowAll && value === "ALL") && !selectedArea;

  const handleSelectArea = (areaId: number, areaName: string) => {
    if (allowAll) {
      (onChange as (val: number | "ALL", name: string) => void)(areaId, areaName);
    } else {
      (onChange as (val: number, name: string) => void)(areaId, areaName);
    }
    setOpen(false);
  };

  const handleSelectAll = () => {
    if (allowAll) {
      (onChange as (val: number | "ALL", name: string) => void)("ALL", resolvedAllLabel);
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {required && !allowAll && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={selectedArea ? String(selectedArea.areaId) : ""}
          onChange={() => {}}
          className="sr-only"
        />
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`crm-input relative flex items-center text-left pl-3.5 pr-10 transition-colors focus:!ring-0 focus:!border-[#1E3A8A] ${
          open
            ? "!border-[#1E3A8A] !ring-0"
            : "hover:border-[#94A3B8]"
        } ${disabled ? "opacity-60 cursor-not-allowed bg-[#F8FAFC]" : "cursor-pointer"} ${
          buttonClassName
        }`}
      >
        <span
          className={`flex items-center gap-2 min-w-0 flex-1 ${
            isPlaceholder ? "text-[#71809A]" : "text-[#17243B] font-medium"
          }`}
        >
          <MapPin className="w-4 h-4 text-[#71809A] shrink-0" />
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 transition-transform ${
            open ? "rotate-180 text-[#1E3A8A]" : "text-[#52627A]"
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-[#E2E8F1] bg-white shadow-xl overflow-hidden min-w-[230px]">
          <div className="p-2 border-b border-[#E2E8F1] bg-[#F8FAFC]">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#71809A] absolute left-2.5 pointer-events-none" />
              <Input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.searchAreas}
                className={cn("h-8 pl-8 pr-7 py-1 rounded-lg text-[13px] focus:ring-0 focus:border-[#1E3A8A]")}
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
            {allowAll && (!search.trim() || resolvedAllLabel.toLowerCase().includes(search.trim().toLowerCase())) && (
              <button
                type="button"
                onClick={handleSelectAll}
                className={`w-full flex items-center justify-between px-3 py-2 text-left text-[13px] transition-colors ${
                  value === "ALL"
                    ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                    : "text-[#17243B] hover:bg-[#F3F6FB]"
                }`}
              >
                <span>{resolvedAllLabel}</span>
                {value === "ALL" && <Check className="w-4 h-4 text-[#2563EB] shrink-0" />}
              </button>
            )}

            {filteredAreas.length === 0 ? (
              <div className="px-3 py-3 text-[13px] text-[#71809A] text-center">
                {t.common.noAreasFound}
              </div>
            ) : (
              filteredAreas.map((area) => {
                const isSelected = selectedArea?.areaId === area.areaId;
                return (
                  <button
                    key={area.areaId}
                    type="button"
                    onClick={() => handleSelectArea(area.areaId, area.areaName)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors ${
                      isSelected
                        ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                        : "text-[#17243B] hover:bg-[#F3F6FB]"
                    }`}
                  >
                    <span className="truncate">{area.areaName}</span>
                    {isSelected && <Check className="w-4 h-4 text-[#2563EB] shrink-0" />}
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
