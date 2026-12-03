"use client";

import { normalizeNigerianPhone } from "@/lib/format";

interface GiftRecipientCardProps {
  isGift: boolean;
  recipientName: string;
  recipientPhone: string;
  giftNote: string;
  errors?: {
    recipientName?: string;
    recipientPhone?: string;
  };
  onToggleGift: (checked: boolean) => void;
  onChange: (
    field: "recipientName" | "recipientPhone" | "giftNote",
    value: string
  ) => void;
}

export function GiftRecipientCard({
  isGift,
  recipientName,
  recipientPhone,
  giftNote,
  errors,
  onToggleGift,
  onChange,
}: GiftRecipientCardProps) {
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-all ${
        isGift
          ? "bg-farm-mist/60 border-farm-emerald"
          : "bg-farm-cream/70 border-farm-border"
      }`}
    >
      <label className="flex items-start justify-between gap-3 cursor-pointer">
        <div>
          <span className="text-xs sm:text-sm font-bold text-farm-forest block">
            Send as a gift (deliver to someone else, e.g., ageing parents)
          </span>
          <span className="text-[11px] text-farm-slate block mt-0.5">
            Deliveries go directly to your recipient in Abuja while all receipts
            stay under your email.
          </span>
        </div>
        <input
          id="chk-gift-toggle"
          type="checkbox"
          checked={isGift}
          onChange={(e) => onToggleGift(e.target.checked)}
          className="w-4 h-4 mt-1 shrink-0 accent-farm-forest"
        />
      </label>

      {isGift && (
        <div className="pt-4 border-t border-farm-border/80 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="chk-rec-name"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Recipient Full Name *
              </label>
              <input
                id="chk-rec-name"
                type="text"
                value={recipientName}
                aria-invalid={Boolean(errors?.recipientName)}
                aria-describedby={
                  errors?.recipientName ? "chk-rec-name-err" : undefined
                }
                onChange={(e) => onChange("recipientName", e.target.value)}
                placeholder="e.g. Chief & Mrs. Okafor"
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border text-base sm:text-sm focus:border-farm-emerald ${
                  errors?.recipientName
                    ? "border-farm-terracotta"
                    : "border-farm-border"
                }`}
              />
              {errors?.recipientName && (
                <p
                  id="chk-rec-name-err"
                  role="alert"
                  className="text-xs text-farm-terracotta font-medium mt-1"
                >
                  {errors.recipientName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="chk-rec-phone"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Recipient Phone (+234) *
              </label>
              <div
                className={`flex min-h-[44px] rounded-xl bg-white border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25 ${
                  errors?.recipientPhone
                    ? "border-farm-terracotta"
                    : "border-farm-border"
                }`}
              >
                <span className="px-3 py-2.5 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center shrink-0">
                  +234
                </span>
                <input
                  id="chk-rec-phone"
                  type="tel"
                  value={recipientPhone}
                  aria-invalid={Boolean(errors?.recipientPhone)}
                  aria-describedby={
                    errors?.recipientPhone ? "chk-rec-phone-err" : undefined
                  }
                  onChange={(e) =>
                    onChange(
                      "recipientPhone",
                      normalizeNigerianPhone(e.target.value)
                    )
                  }
                  placeholder="809 222 4410"
                  className="w-full px-3 py-2.5 bg-transparent text-base sm:text-sm focus:outline-none"
                />
              </div>
              {errors?.recipientPhone && (
                <p
                  id="chk-rec-phone-err"
                  role="alert"
                  className="text-xs text-farm-terracotta font-medium mt-1"
                >
                  {errors.recipientPhone}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="chk-gift-note"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Optional Gift Note (Printed on Packing Slip)
              </label>
              <input
                id="chk-gift-note"
                type="text"
                value={giftNote}
                onChange={(e) => onChange("giftNote", e.target.value)}
                placeholder="e.g. Fresh weekly fruits & prep veggies with love"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
