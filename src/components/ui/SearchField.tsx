"use client";

import React from "react";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function SearchField({
  value,
  onChange,
  placeholder = "Søk...",
  className = "",
  disabled = false,
}: SearchFieldProps) {
  return (
    <div
      className={["relative max-w-[260px] w-full", className]
        .filter(Boolean)
        .join(" ")}
    >
      <input
        type="search"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-w-0 rounded-[8px] border border-border-input bg-surface px-[10px] py-[8px] text-[13px] text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand disabled:opacity-60 disabled:cursor-not-allowed"
      />
    </div>
  );
}

export default SearchField;
