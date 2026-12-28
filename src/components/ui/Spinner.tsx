import React from "react";

export type SpinnerSize = "small" | "medium" | "large";

export interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
  label?: string;
}

const sizeMap: Record<SpinnerSize, string> = {
  small: "w-3.5 h-3.5 border-2",
  medium: "w-5 h-5 border-2",
  large: "w-8 h-8 border-[3px]",
};

export function Spinner({
  size = "medium",
  className = "",
  label = "Loading...",
}: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={[
        "inline-block rounded-full border-border-input border-t-brand animate-spin",
        sizeMap[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export default Spinner;
