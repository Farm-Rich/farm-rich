"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import {
  INDIVIDUAL_ITEMS,
  type CuratedBox,
  type IndividualProduceItem,
} from "@/lib/catalogData";
import type { AddonFrequency } from "@/lib/validators";
import { formatKoboToNaira } from "@/lib/format";
import { useModalLock } from "@/lib/useModalLock";
import { useCartStore } from "@/store/useCartStore";
import { FallbackImage } from "@/components/ui/FallbackImage";

interface BoxCustomizeModalProps {
  box: CuratedBox | null;
  individualItems?: IndividualProduceItem[];
  onClose: () => void;
}

export function BoxCustomizeModal({
  box,
  individualItems = INDIVIDUAL_ITEMS,
  onClose,
}: BoxCustomizeModalProps) {
  const planType = useCartStore((s) => s.planType);
  const addCustomizedBox = useCartStore((s) => s.addCustomizedBox);

  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [addonFrequency, setAddonFrequency] = useState<AddonFrequency>("ONCE");
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedAddonIds([]);
    setAddonFrequency("ONCE");
  }, [box?.id]);

  useModalLock({ isOpen: Boolean(box), onClose, containerRef: modalRef });

  if (!box) return null;

  const isMonthly = planType === "FOUR_WEEK_MONTHLY";
  const mult = isMonthly && addonFrequency === "ALL_FOUR_WEEKS" ? 4 : 1;
  const addonOptions = individualItems
    .filter((item) => item.stockStatus !== "OUT_OF_STOCK")
    .slice(0, 4);

  const basePriceKobo = isMonthly ? box.monthlyPriceKobo : box.weeklyPriceKobo;
  const addonsTotalKobo = selectedAddonIds.reduce((sum, id) => {
    const found = addonOptions.find((opt) => opt.id === id);
    return sum + (found ? found.priceKobo * mult : 0);
  }, 0);
  const calculatedTotalKobo = basePriceKobo + addonsTotalKobo;

  function toggleAddon(id: string) {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleCommit() {
    if (!box) return;
    const chosenAddons = addonOptions
      .filter((opt) => selectedAddonIds.includes(opt.id))
      .map((opt) => ({
        id: opt.id,
        name: opt.name,
        unitPriceKobo: opt.priceKobo,
      }));

    addCustomizedBox(box.id, chosenAddons, isMonthly ? addonFrequency : "ONCE");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-farm-deep/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="box-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[92dvh] overflow-hidden shadow-2xl border border-farm-border flex flex-col focus:outline-none"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-farm-cream border-b border-farm-border flex items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-farm-emerald">
              Box {box.code} Full Breakdown
            </span>
            <h3
              id="box-modal-title"
              className="font-serif text-xl sm:text-2xl font-semibold text-farm-forest"
            >
              {box.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close box details"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white border border-farm-border text-farm-slate hover:text-farm-forest shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div className="relative w-full sm:w-40 h-32 rounded-2xl border border-farm-border overflow-hidden shrink-0 bg-farm-mist">
              <FallbackImage
                src={box.imageUrl}
                fallbackSrc={box.fallbackImageUrl}
                alt={box.name}
                sizes="(max-width: 640px) 100vw, 160px"
                className="object-cover"
              />
            </div>
            <div className="space-y-2.5">
              <p className="text-sm text-farm-slate leading-relaxed">
                {box.description}
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-farm-mist text-farm-forest text-xs font-bold">
                <span>
                  {isMonthly
                    ? "4-Week Monthly Subscription (4 Weekly Deliveries)"
                    : "1-Week One-Time Delivery (Single Drop-Off)"}
                </span>
              </div>
              <p className="text-[11px] text-farm-emerald font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Zero silent swaps: locked itemized receipt &amp; customer-approved substitutions.
                </span>
              </p>
            </div>
          </div>

          {/* Exact Box Contents */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-farm-forest mb-2.5">
              Exact Weekly Box Contents
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {box.contents.map((item) => (
                <div
                  key={item}
                  className="p-2.5 rounded-xl bg-farm-cream border border-farm-border/70 text-xs text-farm-charcoal flex items-start gap-2"
                >
                  <Check className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Add-Ons */}
          <div className="rounded-2xl bg-farm-mist/85 border border-farm-sage/30 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-farm-forest">
                  Attach Optional Add-Ons
                </h4>
                <p className="text-xs text-farm-slate">
                  Include extra prep packs, fruits, or soup essentials with this
                  box.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white border border-farm-border text-[11px] font-bold text-farm-forest self-start sm:self-auto">
                {!isMonthly
                  ? "Single Delivery (1x)"
                  : addonFrequency === "ALL_FOUR_WEEKS"
                    ? "All 4 Deliveries (4x)"
                    : "Week 1 Only (1x)"}
              </span>
            </div>

            {isMonthly && (
              <div className="p-3 rounded-xl bg-white border border-farm-border space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-farm-forest block">
                  Add-On Delivery Schedule:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAddonFrequency("ONCE")}
                    className={`px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-all ${
                      addonFrequency === "ONCE"
                        ? "font-bold bg-farm-forest text-white"
                        : "font-semibold bg-farm-cream text-farm-charcoal border border-farm-border"
                    }`}
                  >
                    <span>Week 1 Only</span>
                    <span className="text-[10px]">1x Cost</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddonFrequency("ALL_FOUR_WEEKS")}
                    className={`px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-all ${
                      addonFrequency === "ALL_FOUR_WEEKS"
                        ? "font-bold bg-farm-forest text-white"
                        : "font-semibold bg-farm-cream text-farm-charcoal border border-farm-border"
                    }`}
                  >
                    <span>All 4 Weekly Deliveries</span>
                    <span
                      className={`text-[10px] font-bold ${
                        addonFrequency === "ALL_FOUR_WEEKS"
                          ? "text-farm-turmeric"
                          : "text-farm-emerald"
                      }`}
                    >
                      4x Cost
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {addonOptions.map((opt) => {
                const checked = selectedAddonIds.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center justify-between p-3 rounded-xl bg-white border cursor-pointer gap-3 transition-colors ${
                      checked
                        ? "border-farm-emerald bg-farm-cream/50"
                        : "border-farm-border hover:border-farm-sage"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(opt.id)}
                        className="w-4 h-4 accent-farm-forest rounded"
                      />
                      <div>
                        <span className="text-xs sm:text-sm font-semibold text-farm-charcoal block">
                          {opt.name}
                        </span>
                        <span className="text-[11px] text-farm-slate">
                          {opt.unitLabel} &bull;{" "}
                          {mult === 4 ? "All 4 deliveries" : "1x delivery"}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-farm-forest shrink-0">
                      +{formatKoboToNaira(opt.priceKobo * mult)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-farm-cream border-t border-farm-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs text-farm-slate block">
              Total Package Price
            </span>
            <span className="font-serif text-2xl font-bold text-farm-forest">
              {formatKoboToNaira(calculatedTotalKobo)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCommit}
            className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-farm-cta text-white font-bold text-sm shadow-md"
          >
            Add Box to Basket
          </button>
        </div>
      </div>
    </div>
  );
}
