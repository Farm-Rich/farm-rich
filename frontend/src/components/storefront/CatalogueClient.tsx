"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, X } from "lucide-react";
import {
  CATALOGUE_CATEGORIES,
  CURATED_BOXES,
  INDIVIDUAL_ITEMS,
  type CatalogueCategory,
  type CuratedBox,
  type IndividualProduceItem,
} from "@/lib/catalogData";
import type { AddonFrequency } from "@/lib/validators";
import { formatKoboToNaira } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";
import { CuratedBoxCard } from "@/components/storefront/CuratedBoxCard";
import { BoxCustomizeModal } from "@/components/storefront/BoxCustomizeModal";
import { FallbackImage } from "@/components/ui/FallbackImage";

type SortMode = "featured" | "price-asc" | "price-desc";

interface CatalogueClientProps {
  boxes?: CuratedBox[];
  individualItems?: IndividualProduceItem[];
  serverCutoffIso?: string;
}

export function CatalogueClient({
  boxes = CURATED_BOXES,
  individualItems = INDIVIDUAL_ITEMS,
}: CatalogueClientProps) {
  const planType = useCartStore((s) => s.planType);
  const setPlanType = useCartStore((s) => s.setPlanType);
  const cartItems = useCartStore((s) => s.items);
  const quickAddBox = useCartStore((s) => s.quickAddBox);
  const addIndividualItem = useCartStore((s) => s.addIndividualItem);

  const [hydrated, setHydrated] = useState(false);

  const [activeCategory, setActiveCategory] =
    useState<CatalogueCategory>("All Items");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("featured");
  const [itemFreqs, setItemFreqs] = useState<Record<string, AddonFrequency>>(
    () =>
      Object.fromEntries(
        individualItems.map((item) => [item.id, "ONCE" as AddonFrequency])
      )
  );
  const [modalBox, setModalBox] = useState<CuratedBox | null>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const isMonthly = planType === "FOUR_WEEK_MONTHLY";
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredBoxes = useMemo(() => {
    const list = boxes.filter((box) => {
      const matchCat =
        activeCategory === "All Items" || activeCategory === "Curated Boxes";
      const matchTxt =
        !normalizedQuery ||
        `${box.name} ${box.code} ${box.contents.join(" ")}`
          .toLowerCase()
          .includes(normalizedQuery);
      return matchCat && matchTxt;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) =>
        isMonthly
          ? a.monthlyPriceKobo - b.monthlyPriceKobo
          : a.weeklyPriceKobo - b.weeklyPriceKobo
      );
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) =>
        isMonthly
          ? b.monthlyPriceKobo - a.monthlyPriceKobo
          : b.weeklyPriceKobo - a.weeklyPriceKobo
      );
    }
    return list;
  }, [boxes, activeCategory, normalizedQuery, sortBy, isMonthly]);

  const filteredItems = useMemo(() => {
    const list = individualItems.filter((item) => {
      const matchCat =
        activeCategory === "All Items" || activeCategory === item.category;
      const matchTxt =
        !normalizedQuery ||
        `${item.name} ${item.unitLabel} ${item.category}`
          .toLowerCase()
          .includes(normalizedQuery);
      return matchCat && matchTxt;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.priceKobo - b.priceKobo);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.priceKobo - a.priceKobo);
    }
    return list;
  }, [individualItems, activeCategory, normalizedQuery, sortBy]);

  const totalResults = filteredBoxes.length + filteredItems.length;

  function getBoxBasketQty(boxId: string): number {
    if (!hydrated) return 0;
    return cartItems
      .filter((entry) => entry.type === "box" && entry.refId === boxId)
      .reduce((sum, entry) => sum + entry.qty, 0);
  }

  return (
    <>
      {/* 12-Column Storefront Hero Header */}
      <section className="bg-farm-hero text-farm-cream border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-farm-turmeric text-xs font-bold uppercase tracking-wider">
                <span>Abuja Weekly Harvest &bull; Farm-to-Door Catalogue</span>
              </div>
              <div className="space-y-2.5">
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-semibold text-white leading-[1.15]">
                  Weekly Produce &amp; Curated Boxes
                </h1>
                <p className="text-sm sm:text-base text-farm-cream/85 leading-relaxed max-w-2xl">
                  Procured strictly against confirmed orders for peak freshness.
                  Choose a ready-made Nigerian farm box or pair individual
                  market packs with your weekly schedule.
                </p>
              </div>
              <div className="pt-1">
                <div className="inline-flex flex-col sm:flex-row bg-white/10 p-1.5 rounded-2xl border border-white/15 w-full sm:w-auto gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPlanType("FOUR_WEEK_MONTHLY")}
                    className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
                      isMonthly
                        ? "bg-farm-cream text-farm-forest font-bold shadow-sm"
                        : "text-farm-cream hover:bg-white/10 font-semibold"
                    }`}
                  >
                    <span>4-Week Subscription</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-farm-turmeric text-farm-deep whitespace-nowrap">
                      Save 8%
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanType("ONE_TIME_WEEKLY")}
                    className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all text-center ${
                      !isMonthly
                        ? "bg-farm-cream text-farm-forest font-bold shadow-sm"
                        : "text-farm-cream hover:bg-white/10 font-semibold"
                    }`}
                  >
                    1-Week One-Time
                  </button>
                </div>
              </div>
            </div>

            {/* Abuja Harvest Schedule & Price-Lock Card (No Duplicate Countdown) */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 border border-white/15 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 text-farm-turmeric text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Price-Locked Abuja Harvest</span>
                </div>
                <p className="text-xs sm:text-sm text-farm-cream/85 leading-relaxed">
                  Complete checkout before{" "}
                  <strong className="text-white">
                    Thursday at 6:00 PM WAT
                  </strong>{" "}
                  to lock in your box price across all 4 weeks and reserve this
                  cycle&apos;s delivery window.
                </p>
                <div className="border-t border-white/10 pt-4 grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs text-farm-cream/70 block">
                      Dispatch days
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-white">
                      Saturday &amp; Wednesday
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-farm-cream/70 block">
                      Abuja delivery
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-white">
                      From ₦1,500 / drop
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Single-Row Sticky Filter Bar */}
      <section className="sticky top-20 z-30 bg-white/90 backdrop-blur-md border-b border-farm-border shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {CATALOGUE_CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? "bg-farm-forest text-white shadow-xs"
                        : "bg-farm-cream text-farm-slate border border-farm-border hover:text-farm-forest"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden md:inline-block text-xs font-semibold text-farm-slate whitespace-nowrap mr-1">
                {totalResults} item{totalResults === 1 ? "" : "s"}
              </span>
              <div className="relative flex-1 sm:w-64">
                <label htmlFor="catalogue-search" className="sr-only">
                  Search produce and curated boxes
                </label>
                <Search
                  aria-hidden="true"
                  className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="catalogue-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Ugu, Pineapple, Egusi..."
                  className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <label htmlFor="catalogue-sort" className="sr-only">
                Sort catalogue items
              </label>
              <select
                id="catalogue-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-semibold text-farm-forest focus:border-farm-emerald cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Catalogue Grids */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-14">
        {totalResults === 0 && (
          <div className="rounded-3xl bg-white border border-farm-border p-12 text-center space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-farm-forest">
              No matching harvest items found
            </h2>
            <p className="text-sm text-farm-slate">
              Try searching for Ugu, Tomatoes, Pineapple, or reset your category
              filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("All Items");
                setSearchQuery("");
                setSortBy("featured");
              }}
              className="px-5 py-2.5 rounded-xl bg-farm-forest text-white text-xs font-bold"
            >
              Reset Filters
            </button>
          </div>
        )}

        {filteredBoxes.length > 0 && (
          <section className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-farm-border pb-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-farm-sage">
                  Ready-Made Harvest Bundles ({filteredBoxes.length})
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-farm-forest mt-1 leading-tight">
                  Curated Weekly Boxes
                </h2>
                <p className="text-xs sm:text-sm text-farm-slate mt-1">
                  Inspect every item upfront, attach optional 1x or 4x add-ons,
                  and lock your price before Thursday 6:00 PM WAT.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-farm-mist border border-farm-sage/30 text-xs font-bold text-farm-emerald self-start md:self-auto shrink-0">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {isMonthly
                    ? "4-Week Plan Active (8% Savings + Price Lock)"
                    : "1-Week One-Time Pricing"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 max-w-5xl mx-auto items-stretch">
              {filteredBoxes.map((box) => (
                <CuratedBoxCard
                  key={box.id}
                  box={box}
                  planType={planType}
                  variant="catalogue"
                  inBasketQty={getBoxBasketQty(box.id)}
                  onCustomize={setModalBox}
                  onQuickAdd={quickAddBox}
                />
              ))}
            </div>
          </section>
        )}

        {filteredItems.length > 0 && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-farm-border pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-farm-sage">
                  Individual Packs &amp; Box Extras
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-farm-forest mt-1">
                  Fresh Produce &amp; Checkout Add-Ons
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-farm-slate">
                Order standalone packs or attach extras to your curated box.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredItems.map((item) => {
                const isOut = item.stockStatus === "OUT_OF_STOCK";
                const isLimited = item.stockStatus === "LIMITED";
                const freq = itemFreqs[item.id] || "ONCE";
                const effectivePriceKobo =
                  isMonthly && freq === "ALL_FOUR_WEEKS"
                    ? item.priceKobo * 4
                    : item.priceKobo;

                return (
                  <article
                    key={item.id}
                    className={`rounded-3xl bg-white border border-farm-border shadow-editorial ${
                      isOut ? "opacity-75" : ""
                    } flex flex-col justify-between overflow-hidden`}
                  >
                    <div>
                      <div className="relative h-44 bg-farm-mist overflow-hidden">
                        <FallbackImage
                          src={item.imageUrl}
                          fallbackSrc={item.fallbackImageUrl}
                          alt={item.name}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className={`object-cover ${isOut ? "grayscale" : ""}`}
                        />
                        <span
                          className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isOut
                              ? "bg-farm-charcoal/85 text-white"
                              : isLimited
                                ? "bg-farm-terracotta text-white"
                                : "bg-white/95 text-farm-emerald"
                          }`}
                        >
                          {item.statusLabel}
                        </span>
                      </div>

                      <div className="p-5 space-y-3">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-farm-sage">
                            {item.category}
                          </span>
                          <h3 className="font-serif text-lg font-semibold text-farm-forest leading-snug mt-0.5">
                            {item.name}
                          </h3>
                          <p className="text-xs text-farm-slate font-medium mt-0.5">
                            {item.unitLabel}
                          </p>
                        </div>

                        {!isOut && isMonthly && (
                          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-farm-cream border border-farm-border">
                            <button
                              type="button"
                              onClick={() =>
                                setItemFreqs((prev) => ({
                                  ...prev,
                                  [item.id]: "ONCE",
                                }))
                              }
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                                freq === "ONCE"
                                  ? "bg-farm-forest text-white"
                                  : "text-farm-slate hover:text-farm-forest"
                              }`}
                            >
                              Week 1 (1x)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setItemFreqs((prev) => ({
                                  ...prev,
                                  [item.id]: "ALL_FOUR_WEEKS",
                                }))
                              }
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                                freq === "ALL_FOUR_WEEKS"
                                  ? "bg-farm-forest text-white"
                                  : "text-farm-slate hover:text-farm-forest"
                              }`}
                            >
                              All 4 Wks (4x)
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-2">
                      <div className="pt-3 border-t border-farm-border/70 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-serif text-xl font-bold text-farm-forest block">
                            {formatKoboToNaira(effectivePriceKobo)}
                          </span>
                          <span className="text-[11px] text-farm-slate">
                            {isOut
                              ? "Unavailable"
                              : isMonthly && freq === "ALL_FOUR_WEEKS"
                                ? "4 weekly packs"
                                : "Per pack"}
                          </span>
                        </div>
                        {isOut ? (
                          <button
                            type="button"
                            disabled
                            className="px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-farm-slate text-xs font-bold cursor-not-allowed"
                          >
                            Unavailable
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addIndividualItem(item.id, freq)}
                            className="px-4 py-2.5 rounded-xl bg-farm-cta text-white text-xs font-bold shadow-xs"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <BoxCustomizeModal
        box={modalBox}
        individualItems={individualItems}
        onClose={() => setModalBox(null)}
      />
    </>
  );
}
