"use client";

import React from "react";
import { Menu } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export interface HeaderProps {
  title?: string;
  subtitle?: string;
  mobileTitle?: string;
  pillLabel?: string;
  exportLabel?: string;
  onOpenSidebar: () => void;
  onExport?: () => void;
  actions?: React.ReactNode;
}

export function Header({
  title,
  subtitle,
  mobileTitle,
  pillLabel,
  exportLabel = "Export",
  onOpenSidebar,
  onExport,
  actions,
}: HeaderProps) {
  const hasDesktopContent = Boolean(title || subtitle || pillLabel || onExport || actions);

  return (
    <header
      className={[
        "flex flex-col md:flex-row md:justify-between md:items-center gap-[12px]",
        hasDesktopContent ? "mb-[23px]" : "lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-border-card px-4 py-2.5",
      ].join(" ")}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open menu"
          className="lg:hidden no-print shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-border-button bg-surface text-ink-secondary hover:bg-[#f6f9fc]"
        >
          <Menu className="w-5 h-5" />
        </button>

        {title ? (
          <div className="min-w-0">
            <h1 className="m-0 text-[22px] sm:text-[26px] font-bold text-ink leading-[1.2] truncate">
              {title}
            </h1>
            {subtitle && (
              <div className="text-[12px] sm:text-[13px] text-ink-muted leading-[1.25] mt-0.5">
                {subtitle}
              </div>
            )}
          </div>
        ) : mobileTitle ? (
          <span className="lg:hidden text-sm font-bold text-ink truncate">
            {mobileTitle}
          </span>
        ) : null}
      </div>

      {(pillLabel || onExport || actions) && (
        <div className="flex items-center gap-[9px] flex-wrap no-print">
          {pillLabel && <Badge variant="pill">{pillLabel}</Badge>}
          {actions}
          {onExport && (
            <Button variant="secondary" onClick={onExport}>
              {exportLabel}
            </Button>
          )}
        </div>
      )}
    </header>
  );
}

export default Header;
