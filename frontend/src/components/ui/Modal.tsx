"use client";

import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useModalLock } from "@/lib/useModalLock";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  maxWidthClass?: string;
  disableEscape?: boolean;
  hideCloseButton?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  title,
  eyebrow,
  maxWidthClass = "max-w-2xl",
  disableEscape = false,
  hideCloseButton = false,
  children,
  footer,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalLock({ isOpen, onClose, disableEscape, containerRef: dialogRef });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-farm-deep/75"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !disableEscape) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`bg-white rounded-3xl ${maxWidthClass} w-full max-h-[92dvh] overflow-hidden shadow-2xl border border-farm-border flex flex-col focus:outline-none`}
      >
        <div className="px-6 py-4 bg-farm-cream border-b border-farm-border flex items-center justify-between gap-4">
          <div>
            {eyebrow && (
              <span className="text-xs font-semibold text-farm-emerald block">
                {eyebrow}
              </span>
            )}
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-farm-forest">
              {title}
            </h2>
          </div>
          {!hideCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white border border-farm-border text-farm-slate hover:text-farm-forest transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="px-6 py-4 bg-farm-cream border-t border-farm-border">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
