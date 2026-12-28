"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type DropdownVariant = "default" | "compact";

export interface DropdownProps {
  options: DropdownOption[];
  value?: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  searchable?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  noOptionsText?: string;
  selectedCountLabel?: string;
  label?: string;
  disabled?: boolean;
  error?: string;
  variant?: DropdownVariant;
  className?: string;
  id?: string;
}

export function Dropdown({
  options,
  value,
  onChange,
  multiple = false,
  searchable = false,
  placeholder = "Velg...",
  searchPlaceholder = "Søk...",
  noOptionsText = "Ingen alternativer",
  selectedCountLabel = "valgt",
  label,
  disabled = false,
  error,
  variant = "default",
  className = "",
  id,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const generatedId = React.useId();
  const controlId = id ?? generatedId;

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const selectedValues = useMemo(() => {
    if (multiple) {
      return Array.isArray(value) ? value : value ? [value] : [];
    }
    return typeof value === "string" ? (value ? [value] : []) : [];
  }, [multiple, value]);

  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const lower = query.trim().toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(lower));
  }, [options, query, searchable]);

  const displayLabel = useMemo(() => {
    if (selectedValues.length === 0) return placeholder;
    if (multiple) {
      if (selectedValues.length === 1) {
        return (
          options.find((o) => o.value === selectedValues[0])?.label ??
          selectedValues[0]
        );
      }
      return `${selectedValues.length} ${selectedCountLabel}`;
    }
    return (
      options.find((o) => o.value === selectedValues[0])?.label ??
      selectedValues[0]
    );
  }, [multiple, options, placeholder, selectedCountLabel, selectedValues]);

  const handleSelect = (optionValue: string) => {
    if (multiple) {
      const exists = selectedValues.includes(optionValue);
      const next = exists
        ? selectedValues.filter((v) => v !== optionValue)
        : [...selectedValues, optionValue];
      onChange(next);
    } else {
      onChange(optionValue);
      setOpen(false);
      setQuery("");
    }
  };

  return (
    <div
      ref={containerRef}
      className={[
        "relative flex flex-col gap-[6px] min-w-0",
        label ? "mb-[14px]" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {label && (
        <label
          htmlFor={controlId}
          className="text-[12px] font-[650] text-ink-label"
        >
          {label}
        </label>
      )}
      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-describedby={error ? `${controlId}-error` : undefined}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={[
          "w-full min-w-0 flex items-center justify-between gap-2 rounded-[8px] border bg-surface text-left text-ink",
          "focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand",
          "disabled:opacity-60 disabled:bg-[#f5f7fb] disabled:cursor-not-allowed",
          variant === "compact"
            ? "px-[10px] py-[7px] text-[13px]"
            : "px-[10px] py-[10px] text-[14px]",
          error ? "border-danger-text" : "border-border-input",
        ].join(" ")}
      >
        <span
          className={[
            "truncate",
            selectedValues.length === 0 ? "text-ink-muted" : "text-ink",
          ].join(" ")}
        >
          {displayLabel}
        </span>
        <span
          aria-hidden="true"
          className={[
            "text-[10px] text-ink-muted shrink-0 transition-transform",
            open ? "rotate-180" : "",
          ].join(" ")}
        >
          ▼
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable={multiple}
          className="absolute left-0 right-0 top-full mt-1 z-40 rounded-[8px] border border-border-input bg-surface shadow-[0_8px_24px_rgba(16,30,54,0.12)] overflow-hidden min-w-[160px] max-w-[calc(100vw-2rem)]"
        >
          {searchable && (
            <div className="p-2 border-b border-border-table">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-[6px] border border-border-input bg-surface px-2.5 py-1.5 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
              />
            </div>
          )}
          <div className="max-h-[240px] overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-[13px] text-ink-muted text-center">
                {noOptionsText}
              </div>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = selectedValues.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onClick={() => handleSelect(option.value)}
                    className={[
                      "w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      isSelected
                        ? "bg-brand-tab-bg text-brand-soft-text font-semibold"
                        : "text-ink hover:bg-[#f3f6fb]",
                    ].join(" ")}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && (
                      <span aria-hidden="true" className="text-[12px] shrink-0">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {error && (
        <span id={`${controlId}-error`} className="text-[12px] text-danger-text">
          {error}
        </span>
      )}
    </div>
  );
}

export default Dropdown;
