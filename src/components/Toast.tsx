"use client";

import { X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

export interface ToastData {
  id: number;
  text: string;
  undo?: () => void;
  error?: boolean;
}

interface ToastProps {
  toast: ToastData;
  t: Dictionary;
  onDismiss: () => void;
  /** Lift out of the way when a bottom sheet is open so it never covers its actions. */
  top?: boolean;
}

export default function Toast({ toast, t, onDismiss, top = false }: ToastProps) {
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4 ${top ? "top-4" : "bottom-5"}`}
    >
      <div
        role={toast.error ? "alert" : "status"}
        aria-live={toast.error ? "assertive" : "polite"}
        className={`animate-fade-in pointer-events-auto flex max-w-full items-center gap-1 rounded-2xl border py-1.5 pl-4 pr-1.5 shadow-card backdrop-blur-md ${
          toast.error ? "border-bad/40 bg-surface" : "border-line-strong bg-surface/95"
        }`}
      >
        <p className="min-w-0 py-2 text-sm font-medium leading-snug text-ink">{toast.text}</p>
        {toast.undo ? (
          <button
            type="button"
            onClick={() => {
              toast.undo?.();
              onDismiss();
            }}
            className="inline-flex h-11 shrink-0 items-center rounded-xl px-3 text-sm font-semibold text-accent-text transition-colors duration-150 hover:bg-accent-soft active:scale-95"
          >
            {t.undo}
          </button>
        ) : (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t.close}
            title={t.close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-ink active:scale-95"
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
