"use client";

import React, { useRef, useState } from "react";

export type ProgressVariant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger";

export type ProgressSize = "small" | "medium" | "large";

export interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: ProgressVariant;
  size?: ProgressSize;
  label?: React.ReactNode;
  valueLabel?: React.ReactNode;
  tooltipContent?: React.ReactNode;
  tooltipPosition?: "top" | "bottom";
  showPercentage?: boolean;
  className?: string;
}

const fillClasses: Record<ProgressVariant, string> = {
  default: "bg-brand-bar group-hover:bg-brand-hover",
  primary: "bg-brand group-hover:bg-brand-hover",
  success: "bg-[#10b981] group-hover:brightness-95",
  warning: "bg-[#f59e0b] group-hover:brightness-95",
  danger: "bg-[#dc2626] group-hover:brightness-95",
};

const sizeClasses: Record<ProgressSize, { track: string; radius: string }> = {
  small: { track: "h-[8px]", radius: "rounded-[9px]" },
  medium: { track: "h-[11px]", radius: "rounded-[9px]" },
  large: { track: "h-[20px]", radius: "rounded-[6px]" },
};

export function ProgressBar({
  value,
  max = 100,
  variant = "default",
  size = "medium",
  label,
  valueLabel,
  tooltipContent,
  tooltipPosition = "top",
  showPercentage = false,
  className = "",
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (value / safeMax) * 100));
  const dims = sizeClasses[size];
  const barWrapRef = useRef<HTMLDivElement>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = barWrapRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    setHoverX(Math.max(12, Math.min(88, xPct)));
  };

  return (
    <div
      ref={barWrapRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverX(null)}
      className={[
        "group relative w-full min-w-0 rounded-lg px-2 py-1.5 -mx-2 transition-colors hover:bg-[#F3F6FB]/75 cursor-default",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {(label !== undefined || valueLabel !== undefined || showPercentage) && (
        <div className="flex justify-between items-center gap-[10px] mb-[8px] [line-height:normal]">
          <span className="text-[16px] text-ink truncate transition-colors group-hover:text-brand">
            {label}
          </span>
          <strong className="text-[16px] font-normal text-ink whitespace-nowrap">
            {valueLabel ?? (showPercentage ? `${Math.round(pct)}%` : null)}
          </strong>
        </div>
      )}

      <div className="relative">
        <div
          role="progressbar"
          aria-valuenow={Math.round(pct)}
          aria-valuemin={0}
          aria-valuemax={100}
          className={[
            "w-full overflow-hidden transition-colors group-hover:bg-[#dce6f5]",
            size === "large" ? "bg-track-barline" : "bg-track-bar",
            dims.track,
            dims.radius,
          ].join(" ")}
        >
          <div
            className={[
              "h-full transition-all duration-300",
              fillClasses[variant],
            ].join(" ")}
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Floating tooltip anchored to the bar itself */}
        {hoverX !== null && (
          <div
            role="tooltip"
            style={{ left: `${hoverX}%` }}
            className={[
              "pointer-events-none absolute -translate-x-1/2 z-30 whitespace-nowrap rounded-xl border border-[#E2E8F1] bg-white px-3 py-2 text-[12px] text-[#334155] shadow-[0_6px_20px_rgba(16,30,54,0.12)]",
              tooltipPosition === "bottom"
                ? "top-full mt-2"
                : "bottom-full mb-2",
            ].join(" ")}
          >
            {tooltipContent ?? (
              <div className="flex items-center gap-2">
                {label && (
                  <span className="font-medium text-[#17243B]">{label}</span>
                )}
                {valueLabel && <span>{valueLabel}</span>}
                <span className="text-[#64748B]">({pct.toFixed(1)}%)</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProgressBar;
