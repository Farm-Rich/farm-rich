"use client";

import { useEffect, useRef, type RefObject } from "react";

interface UseModalLockOptions {
  isOpen: boolean;
  onClose: () => void;
  disableEscape?: boolean;
  containerRef?: RefObject<HTMLElement | null>;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

/**
 * Locks background body scrolling, moves initial focus into the dialog once on
 * open, traps Tab / Shift+Tab inside containerRef, binds Escape key dismissal,
 * and restores keyboard focus to the trigger element on close.
 */
export function useModalLock({
  isOpen,
  onClose,
  disableEscape = false,
  containerRef,
}: UseModalLockOptions) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const disableEscapeRef = useRef(disableEscape);

  // Keep latest callbacks in refs so parent re-renders while typing never
  // re-trigger the modal lock effect or steal focus from inputs.
  useEffect(() => {
    onCloseRef.current = onClose;
    disableEscapeRef.current = disableEscape;
  }, [onClose, disableEscape]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the dialog once on open if focus is currently outside
    const container = containerRef?.current;
    if (container && !container.contains(document.activeElement)) {
      const focusables =
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const firstTarget = focusables[0] || container;
      firstTarget.focus({ preventScroll: true });
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !disableEscapeRef.current) {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab" && containerRef?.current) {
        const focusables = Array.from(
          containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          containerRef.current.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (
            !active ||
            active === first ||
            !containerRef.current.contains(active)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          !active ||
          active === last ||
          !containerRef.current.contains(active)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, containerRef]);
}
