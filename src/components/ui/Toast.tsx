"use client";

import React, { useSyncExternalStore } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

let toastsSnapshot: ToastMessage[] = [];
const listeners = new Set<() => void>();
const EMPTY_TOASTS: ToastMessage[] = [];

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ToastMessage[] {
  return toastsSnapshot;
}

function getServerSnapshot(): ToastMessage[] {
  return EMPTY_TOASTS;
}

export function dismissToast(id: string) {
  toastsSnapshot = toastsSnapshot.filter((item) => item.id !== id);
  emit();
}

export function showToast(
  message: string,
  type: "success" | "error" | "info" = "success"
) {
  const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  toastsSnapshot = [...toastsSnapshot, { id, message, type }];
  emit();
  setTimeout(() => {
    dismissToast(id);
  }, 3600);
}

export function ToastContainer() {
  const toasts = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium bg-white ${
            toast.type === "error"
              ? "border-red-200 text-red-800"
              : toast.type === "info"
              ? "border-blue-200 text-[#17243B]"
              : "border-emerald-200 text-emerald-900"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          ) : toast.type === "info" ? (
            <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-[#71809A] hover:text-[#17243B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
