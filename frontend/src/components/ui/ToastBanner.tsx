"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";

export function ToastBanner() {
  const toastMessage = useCartStore((s) => s.toastMessage);
  const clearToast = useCartStore((s) => s.clearToast);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      clearToast();
    }, 3600);
    return () => clearTimeout(timer);
  }, [toastMessage, clearToast]);

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-3 max-w-md pl-4 pr-2 py-2.5 rounded-2xl bg-farm-forest text-white text-xs sm:text-sm font-medium shadow-2xl border border-white/15"
    >
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full bg-farm-turmeric shrink-0"
      />
      <span className="leading-snug">{toastMessage}</span>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Dismiss notification"
        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-farm-cream/75 hover:text-white hover:bg-white/10 transition-colors shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
