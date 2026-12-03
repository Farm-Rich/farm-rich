"use client";

import {
  Check,
  Lock,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { CuratedBox } from "@/lib/catalogData";
import type { PlanType } from "@/lib/validators";
import { formatKoboToNaira } from "@/lib/format";
import { FallbackImage } from "@/components/ui/FallbackImage";

interface CuratedBoxCardProps {
  box: CuratedBox;
  planType: PlanType;
  variant: "landing" | "catalogue";
  inBasketQty?: number;
  onCustomize: (box: CuratedBox) => void;
  onQuickAdd?: (boxId: string) => void;
}

const BOX_SUBTITLES: Record<string, string> = {
  FM1: "Traditional Nigerian Soups & Greens",
  FM2: "Everyday Abuja Family Staples",
  FM3: "Washed, Chopped & Ready to Cook",
  FM4: "Complete Dry Soup & Pantry Essentials",
};

export function CuratedBoxCard({
  box,
  planType,
  variant,
  inBasketQty = 0,
  onCustomize,
  onQuickAdd,
}: CuratedBoxCardProps) {
  const isMonthly = planType === "FOUR_WEEK_MONTHLY";
  const activePriceKobo = isMonthly ? box.monthlyPriceKobo : box.weeklyPriceKobo;
  const weeklyEquivalentKobo = Math.round(box.monthlyPriceKobo / 4);
  const fullUnbundledKobo = box.weeklyPriceKobo * 4;
  const savingsKobo = fullUnbundledKobo - box.monthlyPriceKobo;
  const fitTag = BOX_SUBTITLES[box.code] || "Curated Weekly Harvest";

  if (variant === "landing") {
    return (
      <article
        className={`group rounded-3xl bg-white border ${
          box.badge ? "border-2 border-farm-emerald" : "border-farm-border"
        } shadow-editorial hover:shadow-lg hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col justify-between`}
      >
        <div>
          <div className="relative h-52 bg-farm-mist overflow-hidden">
            <FallbackImage
              src={box.imageUrl}
              fallbackSrc={box.fallbackImageUrl}
              alt={box.name}
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-farm-deep/75 via-farm-deep/15 to-transparent" />
            <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-farm-deep/85 backdrop-blur-sm text-white text-xs font-bold border border-white/15">
              Box {box.code}
            </span>
            {box.badge && (
              <span
                className={`absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${
                  box.badgeStyle === "turmeric"
                    ? "bg-farm-turmeric text-farm-deep"
                    : "bg-farm-emerald text-white"
                }`}
              >
                {box.badge}
              </span>
            )}
            <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-xs">
              <span className="font-semibold text-farm-cream/95">
                {box.contents.length} Harvest Items
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[11px] font-semibold">
                <Lock className="w-3 h-3 text-farm-turmeric" />
                Price Locked
              </span>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-farm-sage block">
                {fitTag}
              </span>
              <h3 className="font-serif text-xl font-semibold text-farm-forest mt-0.5 leading-snug">
                {box.name}
              </h3>
              <p className="text-sm text-farm-slate mt-1.5 leading-relaxed">
                {box.description}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-farm-cream border border-farm-border/80 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-2xl sm:text-3xl font-bold text-farm-forest">
                    {formatKoboToNaira(activePriceKobo)}
                  </span>
                  <span className="text-xs font-semibold text-farm-slate">
                    {isMonthly ? "/ 4 weeks" : "/ week"}
                  </span>
                </div>
                <p className="text-xs text-farm-emerald font-semibold mt-0.5">
                  {formatKoboToNaira(weeklyEquivalentKobo)} per weekly drop on
                  monthly plan
                </p>
              </div>
              {isMonthly && (
                <span className="px-2.5 py-1 rounded-xl bg-farm-mist border border-farm-sage/30 text-[11px] font-extrabold text-farm-emerald shrink-0">
                  Save {formatKoboToNaira(savingsKobo)}
                </span>
              )}
            </div>

            <ul className="space-y-1.5">
              {box.contents.slice(0, 4).map((item) => (
                <li
                  key={item}
                  className="text-xs sm:text-sm text-farm-charcoal flex items-start gap-2"
                >
                  <Check className="w-4 h-4 text-farm-emerald shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="px-6 pb-6">
          <button
            type="button"
            onClick={() => onCustomize(box)}
            className="w-full py-3.5 px-4 rounded-xl bg-farm-cta text-white text-sm font-bold shadow-sm inline-flex items-center justify-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>View Full Contents &amp; Add-Ons</span>
          </button>
        </div>
      </article>
    );
  }

  const previewItems = box.contents.slice(0, 4);
  const remaining = box.contents.length - previewItems.length;

  return (
    <article
      className={`group rounded-3xl bg-white border ${
        box.badge
          ? "border-2 border-farm-emerald/75 shadow-editorial"
          : "border-farm-border shadow-editorial"
      } hover:shadow-lg hover:-translate-y-0.5 hover:border-farm-sage transition-all duration-300 overflow-hidden flex flex-col justify-between`}
    >
      <div>
        {/* Balanced Editorial Image */}
        <div className="relative h-48 bg-farm-mist overflow-hidden">
          <FallbackImage
            src={box.imageUrl}
            fallbackSrc={box.fallbackImageUrl}
            alt={box.name}
            sizes="(max-width: 768px) 100vw, 500px"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-farm-deep/80 via-farm-deep/20 to-transparent" />

          {/* Top Pills */}
          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-farm-deep/85 backdrop-blur-sm text-white text-xs font-bold border border-white/15">
              Box {box.code}
            </span>

            <div className="flex items-center gap-1.5">
              {inBasketQty > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-farm-cream text-farm-forest text-[11px] font-extrabold shadow-sm">
                  In Basket ({inBasketQty})
                </span>
              )}
              {box.badge && (
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${
                    box.badgeStyle === "turmeric"
                      ? "bg-farm-turmeric text-farm-deep"
                      : "bg-farm-emerald text-white"
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{box.badge}</span>
                </span>
              )}
            </div>
          </div>

          {/* Bottom Image Meta */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-xs">
            <span className="font-semibold text-farm-cream/95">
              {box.contents.length} Items Included
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[11px] font-semibold">
              <Lock className="w-3 h-3 text-farm-turmeric" />
              Price Locked
            </span>
          </div>
        </div>

        {/* Balanced Card Body */}
        <div className="p-5 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-farm-sage block">
              {fitTag}
            </span>
            <h3 className="font-serif text-xl font-semibold text-farm-forest leading-snug mt-0.5">
              {box.name}
            </h3>
            <p className="text-xs sm:text-sm text-farm-slate mt-1.5 leading-relaxed">
              {box.description}
            </p>
          </div>

          {/* Readable Price & Savings Strip */}
          <div className="p-3.5 rounded-2xl bg-farm-cream border border-farm-border/80 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-serif text-2xl font-bold text-farm-forest">
                  {formatKoboToNaira(activePriceKobo)}
                </span>
                <span className="text-xs font-semibold text-farm-slate">
                  {isMonthly ? "/ 4 wks" : "/ week"}
                </span>
              </div>
              <p className="text-xs text-farm-emerald font-semibold mt-0.5">
                {isMonthly ? (
                  <>
                    {formatKoboToNaira(weeklyEquivalentKobo)}/wk &bull;{" "}
                    <span className="line-through text-farm-slate font-normal">
                      {formatKoboToNaira(fullUnbundledKobo)}
                    </span>
                  </>
                ) : (
                  <>Or {formatKoboToNaira(weeklyEquivalentKobo)}/wk on 4-wk plan</>
                )}
              </p>
            </div>
            {isMonthly && (
              <span className="px-2.5 py-1 rounded-xl bg-farm-mist border border-farm-sage/30 text-[11px] font-extrabold text-farm-emerald shrink-0">
                Save {formatKoboToNaira(savingsKobo)}
              </span>
            )}
          </div>

          {/* Readable Single-Column Contents Preview */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-farm-forest mb-2">
              Key Box Contents
            </p>
            <ul className="space-y-1.5">
              {previewItems.map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-2 text-xs sm:text-[13px] text-farm-charcoal leading-snug"
                >
                  <Check className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            {remaining > 0 && (
              <button
                type="button"
                onClick={() => onCustomize(box)}
                className="mt-2 text-xs font-bold text-farm-emerald hover:text-farm-forest underline"
              >
                +{remaining} more item{remaining === 1 ? "" : "s"} in this box
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-5 pb-5 pt-1 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onCustomize(box)}
          className="flex-1 py-2.5 px-3.5 rounded-xl bg-farm-mist text-farm-forest hover:bg-farm-forest hover:text-white border border-farm-sage/35 text-xs sm:text-sm font-bold transition-all inline-flex items-center justify-center gap-1.5"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Customize</span>
        </button>
        <button
          type="button"
          onClick={() => onQuickAdd?.(box.id)}
          className="flex-1 py-2.5 px-3.5 rounded-xl bg-farm-cta text-white text-xs sm:text-sm font-bold shadow-xs inline-flex items-center justify-center gap-1.5"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Add Box</span>
        </button>
      </div>
    </article>
  );
}
