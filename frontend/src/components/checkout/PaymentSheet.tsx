"use client";

import { useRef } from "react";
import { CheckCircle2, Lock, X } from "lucide-react";
import type { PaymentGateway } from "@/lib/validators";
import { formatKoboToNaira } from "@/lib/format";
import { useModalLock } from "@/lib/useModalLock";

interface PaymentSheetProps {
  isOpen: boolean;
  gateway: PaymentGateway;
  customerEmail: string;
  amountKobo: number;
  isVerifying: boolean;
  onClose: () => void;
  onConfirmPayment: () => void;
}

export function PaymentSheet({
  isOpen,
  gateway,
  customerEmail,
  amountKobo,
  isVerifying,
  onClose,
  onConfirmPayment,
}: PaymentSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useModalLock({
    isOpen,
    onClose,
    disableEscape: isVerifying,
    containerRef: sheetRef,
  });

  if (!isOpen) return null;

  const gatewayLabel = gateway === "PAYSTACK" ? "Paystack" : "Flutterwave";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-farm-deep/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-sheet-title"
    >
      <div
        ref={sheetRef}
        tabIndex={-1}
        className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-farm-border focus:outline-none"
      >
        <div className="px-6 py-4 bg-farm-cream border-b border-farm-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-3 rounded-full bg-farm-emerald" />
            <span
              id="payment-sheet-title"
              className="font-bold text-sm text-farm-forest"
            >
              {gatewayLabel} Secure Checkout
            </span>
          </div>
          {!isVerifying && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment window"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-farm-slate hover:text-farm-forest hover:bg-white transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {!isVerifying ? (
          <div className="p-6 sm:p-7 space-y-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-farm-border">
              <div>
                <span className="text-xs font-medium text-farm-slate block">
                  Merchant
                </span>
                <span className="font-serif text-base font-bold text-farm-forest">
                  Farm Rich Food Mart
                </span>
                <span className="text-xs text-farm-slate block mt-0.5">
                  {customerEmail}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-medium text-farm-slate block">
                  Amount due
                </span>
                <span className="font-serif text-2xl font-bold text-farm-emerald tabular-nums">
                  {formatKoboToNaira(amountKobo)}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-farm-cream border border-farm-border space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-farm-forest">
                  Test Card / Instant Transfer
                </span>
                <span className="px-2 py-0.5 rounded bg-farm-mist text-farm-emerald font-bold text-[10px]">
                  Sandbox Mode
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-farm-border flex items-center justify-between text-xs font-mono text-farm-charcoal">
                <span>4084 •••• •••• 4081</span>
                <span className="text-farm-slate">EXP 09/29, CVV 408</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onConfirmPayment}
              className="w-full min-h-[48px] py-3.5 px-5 rounded-xl bg-farm-cta text-white font-bold text-sm shadow-md flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>
                Confirm Payment ({formatKoboToNaira(amountKobo)})
              </span>
            </button>

            <p className="text-xs text-center text-farm-slate">
              Encrypted checkout powered by <strong>{gatewayLabel}</strong>
            </p>
          </div>
        ) : (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-farm-mist text-farm-emerald mx-auto flex items-center justify-center animate-pulse">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h3 className="font-serif text-xl font-semibold text-farm-forest">
                Confirming your {gatewayLabel} payment...
              </h3>
              <p className="text-xs sm:text-sm text-farm-slate leading-relaxed">
                Locking your box price, reserving your Abuja delivery slot, and
                preparing your receipt.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
