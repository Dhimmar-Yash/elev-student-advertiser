import React from "react";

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
  showPercentage?: boolean;
  className?: string;
}

const fillClasses: Record<ProgressVariant, string> = {
  default: "bg-brand-bar",
  primary: "bg-brand",
  success: "bg-[#10b981]",
  warning: "bg-[#f59e0b]",
  danger: "bg-[#dc2626]",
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
  showPercentage = false,
  className = "",
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (value / safeMax) * 100));
  const dims = sizeClasses[size];

  return (
    <div className={["w-full min-w-0", className].filter(Boolean).join(" ")}>
      {(label !== undefined || valueLabel !== undefined || showPercentage) && (
        <div className="flex justify-between items-center gap-[10px] my-[10px] [line-height:normal]">
          <span className="text-[16px] text-ink truncate">{label}</span>
          <strong className="text-[16px] font-bold text-ink whitespace-nowrap">
            {valueLabel ?? (showPercentage ? `${Math.round(pct)}%` : null)}
          </strong>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={[
          "w-full overflow-hidden",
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
    </div>
  );
}

export default ProgressBar;
