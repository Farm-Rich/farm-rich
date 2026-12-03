"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import {
  computeCartTotalsKobo,
  computeEntryTotalKobo,
  useCartStore,
} from "@/store/useCartStore";
import { formatKoboToNaira } from "@/lib/format";
import { useModalLock } from "@/lib/useModalLock";

export function CartDrawer() {
  const [hydrated, setHydrated] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const items = useCartStore((s) => s.items);
  const planType = useCartStore((s) => s.planType);
  const setPlanType = useCartStore((s) => s.setPlanType);
  const selectedZoneId = useCartStore((s) => s.selectedZoneId);
  const updateItemQty = useCartStore((s) => s.updateItemQty);
  const updateItemFrequency = useCartStore((s) => s.updateItemFrequency);
  const removeItem = useCartStore((s) => s.removeItem);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useModalLock({
    isOpen: hydrated && isDrawerOpen,
    onClose: closeDrawer,
    containerRef: drawerRef,
  });

  if (!hydrated || !isDrawerOpen) return null;

  const totals = computeCartTotalsKobo(items, planType, selectedZoneId);
  const isMonthly = planType === "FOUR_WEEK_MONTHLY";

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-farm-deep/65"
      role="dialog"
      aria-modal="true"
      aria-label="Harvest Basket"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="bg-farm-cream w-full max-w-md h-dvh shadow-2xl border-l border-farm-border flex flex-col justify-between focus:outline-none"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-farm-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-farm-emerald" />
              <div>
                <h3 className="font-serif text-xl font-semibold text-farm-forest leading-none">
                  Harvest Basket
                </h3>
                <span className="text-[11px] font-semibold text-farm-emerald">
                  {items.length === 0
                    ? "Ready for your Abuja harvest"
                    : `${totals.totalQuantity} item${
                        totals.totalQuantity === 1 ? "" : "s"
                      } in basket`}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close Harvest Basket"
              className="p-2 rounded-xl bg-farm-cream border border-farm-border text-farm-slate hover:text-farm-forest transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Inline 1-Week / 4-Week Plan Switcher when basket has items */}
          {items.length > 0 && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-farm-cream border border-farm-border">
              <button
                type="button"
                onClick={() => setPlanType("FOUR_WEEK_MONTHLY")}
                className={`py-1.5 px-2.5 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 ${
                  isMonthly
                    ? "bg-farm-forest text-white font-bold shadow-xs"
                    : "text-farm-slate hover:text-farm-forest font-semibold"
                }`}
              >
                <span>4-Week Plan</span>
                <span className="px-1.5 py-0.5 rounded bg-farm-turmeric text-farm-deep text-[9px] font-extrabold">
                  -8%
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPlanType("ONE_TIME_WEEKLY")}
                className={`py-1.5 px-2.5 rounded-lg text-xs transition-all ${
                  !isMonthly
                    ? "bg-farm-forest text-white font-bold shadow-xs"
                    : "text-farm-slate hover:text-farm-forest font-semibold"
                }`}
              >
                1-Week One-Time
              </button>
            </div>
          )}
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-farm-mist text-farm-emerald flex items-center justify-center">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-xs">
                <p className="font-serif text-xl font-semibold text-farm-forest">
                  Your Harvest Basket is empty
                </p>
                <p className="text-xs text-farm-slate leading-relaxed">
                  Pick a curated Nigerian produce box or individual market packs
                  for this Saturday&apos;s Abuja delivery.
                </p>
              </div>
              <Link
                href="/catalogue"
                onClick={closeDrawer}
                className="inline-flex px-6 py-3 rounded-xl bg-farm-cta text-white text-xs font-bold shadow-sm"
              >
                Explore Curated Boxes &rarr;
              </Link>
            </div>
          ) : (
            items.map((entry) => {
              const lineKobo = computeEntryTotalKobo(entry, planType);
              return (
                <div
                  key={entry.uid}
                  className="p-4 rounded-2xl bg-white border border-farm-border space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-farm-emerald block">
                        {isMonthly
                          ? entry.type === "box"
                            ? "4-Week Plan"
                            : entry.addonFrequency === "ALL_FOUR_WEEKS"
                              ? "All 4 Deliveries (4x)"
                              : "Week 1 Only (1x)"
                          : "1-Week Plan"}
                      </span>
                      <h4 className="font-serif text-base font-semibold text-farm-forest leading-snug">
                        {entry.name}
                      </h4>
                      {entry.type === "item" && (
                        <p className="text-[11px] text-farm-slate mt-0.5">
                          {entry.unitLabel}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(entry.uid)}
                      aria-label={`Remove ${entry.name}`}
                      className="p-1.5 rounded-lg text-farm-slate hover:text-farm-terracotta hover:bg-farm-terracottaTint/50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {entry.type === "box" && entry.addons.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-farm-cream border border-farm-border/70 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-farm-slate block">
                        Add-Ons (
                        {isMonthly && entry.addonFrequency === "ALL_FOUR_WEEKS"
                          ? "All 4 Weeks"
                          : "Week 1 Only"}
                        )
                      </span>
                      {entry.addons.map((addon) => (
                        <div
                          key={addon.id}
                          className="flex items-center justify-between text-[11px] text-farm-charcoal"
                        >
                          <span>+ {addon.name}</span>
                          <span className="font-semibold text-farm-forest">
                            {formatKoboToNaira(
                              addon.unitPriceKobo *
                                (isMonthly &&
                                entry.addonFrequency === "ALL_FOUR_WEEKS"
                                  ? 4
                                  : 1)
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline 1x / 4x Schedule Switcher on 4-Week Plan */}
                  {isMonthly &&
                    (entry.type === "item" || entry.addons.length > 0) && (
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-farm-cream border border-farm-border">
                        <button
                          type="button"
                          onClick={() => updateItemFrequency(entry.uid, "ONCE")}
                          className={`py-1 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                            entry.addonFrequency === "ONCE"
                              ? "bg-farm-forest text-white"
                              : "text-farm-slate hover:text-farm-forest"
                          }`}
                        >
                          {entry.type === "box"
                            ? "Add-Ons: Week 1 (1x)"
                            : "Week 1 Only (1x)"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateItemFrequency(entry.uid, "ALL_FOUR_WEEKS")
                          }
                          className={`py-1 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                            entry.addonFrequency === "ALL_FOUR_WEEKS"
                              ? "bg-farm-forest text-white"
                              : "text-farm-slate hover:text-farm-forest"
                          }`}
                        >
                          {entry.type === "box"
                            ? "Add-Ons: All 4 Wks (4x)"
                            : "All 4 Weeks (4x)"}
                        </button>
                      </div>
                    )}

                  <div className="flex items-center justify-between pt-2 border-t border-farm-border/60">
                    <div className="inline-flex items-center rounded-xl bg-farm-cream border border-farm-border">
                      <button
                        type="button"
                        onClick={() => updateItemQty(entry.uid, -1)}
                        aria-label={`Decrease quantity of ${entry.name}`}
                        className="w-7 h-7 flex items-center justify-center font-bold text-farm-forest hover:bg-farm-mist rounded-l-xl"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold tabular-nums">
                        {entry.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateItemQty(entry.uid, 1)}
                        aria-label={`Increase quantity of ${entry.name}`}
                        className="w-7 h-7 flex items-center justify-center font-bold text-farm-forest hover:bg-farm-mist rounded-r-xl"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-bold text-sm text-farm-forest">
                      {formatKoboToNaira(lineKobo)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Subtotal & Checkout CTA (Only shown when basket has items) */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-farm-border space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-base font-bold text-farm-forest">
                <span>Basket Subtotal</span>
                <span className="font-serif text-xl">
                  {formatKoboToNaira(totals.subtotalKobo)}
                </span>
              </div>
              {isMonthly && totals.monthlySavingsKobo > 0 && (
                <p className="text-xs font-semibold text-farm-emerald flex justify-between">
                  <span>4-Week Plan Savings (-8%)</span>
                  <span>-{formatKoboToNaira(totals.monthlySavingsKobo)}</span>
                </p>
              )}
              <p className="text-[11px] text-farm-slate">
                Abuja zone delivery fee calculated at checkout.
              </p>
            </div>

            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="block w-full py-3.5 rounded-xl bg-farm-cta text-white font-bold text-sm text-center shadow-md"
            >
              Proceed to Scheduled Checkout &rarr;
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
