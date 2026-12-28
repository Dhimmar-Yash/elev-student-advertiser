"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface DatePickerProps {
  label?: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  min?: string;
  max?: string;
  id?: string;
  containerClassName?: string;
}

const WEEKDAYS_NB = ["M", "T", "O", "T", "F", "L", "S"];
const MONTHS_NB_LONG = [
  "januar",
  "februar",
  "mars",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "desember",
];
const MONTHS_NB_SHORT = [
  "jan",
  "feb",
  "mar",
  "apr",
  "mai",
  "jun",
  "jul",
  "aug",
  "sep",
  "okt",
  "nov",
  "des",
];

function parseIsoDate(iso?: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso?: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return "";
  return `${parsed.getDate()} ${MONTHS_NB_SHORT[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

interface PopoverPosition {
  top: number;
  left: number;
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = "dd/mm/åååå",
  error,
  disabled = false,
  min,
  max,
  id,
  containerClassName = "",
}: DatePickerProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const [open, setOpen] = useState(false);
  const [showMonthYear, setShowMonthYear] = useState(false);
  const [viewDate, setViewDate] = useState<Date>(() => {
    return selectedDate ?? new Date();
  });
  const [position, setPosition] = useState<PopoverPosition>({ top: 0, left: 0 });

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const popoverWidth = 288;
    const popoverHeight = 328;
    const margin = 6;

    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= popoverHeight + margin || rect.top < popoverHeight + margin
        ? Math.min(rect.bottom + margin, window.innerHeight - popoverHeight - 8)
        : Math.max(8, rect.top - popoverHeight - margin);

    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - popoverWidth - 8)
    );

    setPosition({ top, left });
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      setViewDate(selectedDate ?? new Date());
      setShowMonthYear(false);
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: Array<{ day: number | null; iso: string }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(new Date(year, month, d)) });
    }
    return cells;
  }, [month, year]);

  const todayIso = toIsoDate(new Date());
  const selectedIso = selectedDate ? toIsoDate(selectedDate) : "";

  const isDisabledDay = (iso: string) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    const years: number[] = [];
    for (let y = current - 10; y <= current + 10; y++) {
      years.push(y);
    }
    return years;
  }, []);

  const displayText = formatDisplayDate(value);

  const popoverContent =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={label ?? "Kalender"}
            style={{ top: position.top, left: position.left }}
            className="fixed z-[100] w-[288px] rounded-[14px] border border-border-card bg-surface p-4 shadow-[0_12px_32px_rgba(16,30,54,0.14)]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <button
                type="button"
                onClick={() => setShowMonthYear((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ink hover:text-brand transition-colors"
              >
                <span>
                  {capitalize(MONTHS_NB_LONG[month])} {year}
                </span>
                <span
                  aria-hidden="true"
                  className={[
                    "text-[10px] text-ink-muted transition-transform",
                    showMonthYear ? "rotate-180" : "",
                  ].join(" ")}
                >
                  ▼
                </span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Forrige måned"
                  onClick={() => setViewDate(new Date(year, month - 1, 1))}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-full text-ink-muted hover:bg-[#f3f6fb] hover:text-ink transition-colors"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label="Neste måned"
                  onClick={() => setViewDate(new Date(year, month + 1, 1))}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-full text-ink-muted hover:bg-[#f3f6fb] hover:text-ink transition-colors"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>

            {showMonthYear ? (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                <div className="col-span-3 mb-2">
                  <select
                    aria-label="År"
                    value={year}
                    onChange={(e) =>
                      setViewDate(new Date(Number(e.target.value), month, 1))
                    }
                    className="w-full rounded-[8px] border border-border-input bg-surface px-2.5 py-1.5 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                {MONTHS_NB_SHORT.map((mLabel, mIdx) => {
                  const isCurrent = mIdx === month;
                  return (
                    <button
                      key={mLabel}
                      type="button"
                      onClick={() => {
                        setViewDate(new Date(year, mIdx, 1));
                        setShowMonthYear(false);
                      }}
                      className={[
                        "py-2 rounded-[8px] text-[13px] font-medium capitalize transition-colors",
                        isCurrent
                          ? "bg-sidebar text-white"
                          : "text-ink hover:bg-[#f3f6fb]",
                      ].join(" ")}
                    >
                      {mLabel}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-7 mb-1.5">
                  {WEEKDAYS_NB.map((wd, idx) => (
                    <div
                      key={`${wd}-${idx}`}
                      className="h-7 flex items-center justify-center text-[11.5px] font-medium text-ink-muted"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-0.5">
                  {calendarDays.map((cell) => {
                    if (cell.day === null) {
                      return <div key={cell.iso} className="h-9" />;
                    }
                    const isSelected = cell.iso === selectedIso;
                    const isToday = cell.iso === todayIso;
                    const dayDisabled = isDisabledDay(cell.iso);

                    return (
                      <div
                        key={cell.iso}
                        className="flex items-center justify-center"
                      >
                        <button
                          type="button"
                          disabled={dayDisabled}
                          onClick={() => {
                            onChange(cell.iso);
                            setOpen(false);
                          }}
                          className={[
                            "w-9 h-9 rounded-full text-[13px] flex items-center justify-center transition-colors",
                            "disabled:text-[#b7c6db] disabled:cursor-not-allowed disabled:hover:bg-transparent",
                            isSelected
                              ? "bg-sidebar text-white font-semibold"
                              : isToday
                                ? "text-ink font-semibold ring-1 ring-border-input hover:bg-[#f3f6fb]"
                                : "text-ink hover:bg-[#f3f6fb]",
                          ].join(" ")}
                        >
                          {cell.day}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div
      className={["flex flex-col gap-[6px] mb-[14px]", containerClassName]
        .filter(Boolean)
        .join(" ")}
    >
      {label && (
        <label
          htmlFor={inputId}
          className="text-[12px] font-[650] text-ink-label"
        >
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        id={inputId}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={error ? `${inputId}-error` : undefined}
        onClick={handleToggle}
        className={[
          "w-full min-w-0 flex items-center justify-between gap-2 rounded-[8px] border border-border-input bg-surface p-[10px] text-left text-[15px] [line-height:normal]",
          "focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand",
          "disabled:opacity-60 disabled:bg-[#f5f7fb] disabled:cursor-not-allowed",
        ].join(" ")}
      >
        <span className={displayText ? "text-ink truncate" : "text-ink-muted truncate"}>
          {displayText || placeholder}
        </span>
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-ink-muted"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {error && (
        <span
          id={`${inputId}-error`}
          className="text-[12px] text-[#ef4444] leading-[1.3]"
        >
          {error}
        </span>
      )}

      {popoverContent}
    </div>
  );
}

export default DatePicker;
