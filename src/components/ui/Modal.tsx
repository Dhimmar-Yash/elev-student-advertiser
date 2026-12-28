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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1935]/55 backdrop-blur-[2px] p-[18px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "bg-white rounded-[20px] border border-[#E2E8F1] w-full max-h-[92vh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(11,25,53,0.18)]",
          maxWidthClass
        )}
      >
        {(title || subtitle) && (
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#EEF2F7] shrink-0">
            <div className="min-w-0">
              {title && (
                <h2 className="m-0 text-[19px] font-bold text-[#17243B] leading-snug tracking-tight">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="m-0 mt-0.5 text-[13px] text-[#52627A]">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="shrink-0 w-7 h-7 rounded-full border-[1.5px] border-[#52627A]/60 text-[#52627A] hover:border-[#17243B] hover:text-[#17243B] hover:bg-[#F8FAFC] flex items-center justify-center transition-colors"
            >
              <X className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          </div>
        )}
        <div className="crm-modal-body px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export default Modal;
