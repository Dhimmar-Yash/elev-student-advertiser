"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-2xl",
  headerClassName,
  bodyClassName,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1935a6] p-[18px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "bg-surface rounded-[15px] w-full max-h-[92vh] flex flex-col overflow-hidden shadow-[0_12px_40px_rgba(11,25,53,0.22)]",
          maxWidthClass
        )}
      >
        {(title || subtitle) && (
          <div
            className={cn(
              "flex items-start justify-between gap-4 px-6 py-4 border-b border-border-table shrink-0",
              headerClassName
            )}
          >
            <div className="min-w-0">
              {title && (
                <h2 className="m-0 text-[18px] font-bold text-ink leading-snug">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="m-0 mt-1 text-[13px] text-ink-muted">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="shrink-0 p-1.5 rounded-lg text-ink-muted hover:bg-[#f3f6fb] hover:text-ink transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className={cn("p-6 overflow-y-auto", bodyClassName)}>{children}</div>
      </div>
    </div>
  );
}

export default Modal;
