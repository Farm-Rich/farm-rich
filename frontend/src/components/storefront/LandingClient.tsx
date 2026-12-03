"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Droplets,
  Lock,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Truck,
} from "lucide-react";
import {
  ABUJA_ZONES,
  COVERED_ABUJA_AREAS,
  CURATED_BOXES,
  DELIVERY_SLOTS,
  FAQS_DATA,
  INDIVIDUAL_ITEMS,
  type CuratedBox,
  type DeliverySlot,
  type DeliveryZone,
  type IndividualProduceItem,
} from "@/lib/catalogData";
import { formatKoboToNaira } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";
import { SlotCapacityStrip } from "@/components/storefront/SlotCapacityStrip";
import { CuratedBoxCard } from "@/components/storefront/CuratedBoxCard";
import { BoxCustomizeModal } from "@/components/storefront/BoxCustomizeModal";
import { TestimonialsMarquee } from "@/components/storefront/TestimonialsMarquee";
import { FallbackImage } from "@/components/ui/FallbackImage";

interface LandingClientProps {
  boxes?: CuratedBox[];
  individualItems?: IndividualProduceItem[];
  slots?: DeliverySlot[];
  zones?: DeliveryZone[];
}

export function LandingClient({
  boxes = CURATED_BOXES,
  individualItems = INDIVIDUAL_ITEMS,
  slots = DELIVERY_SLOTS,
  zones = ABUJA_ZONES,
}: LandingClientProps) {
  const planType = useCartStore((s) => s.planType);
  const setPlanType = useCartStore((s) => s.setPlanType);
  const selectedZoneId = useCartStore((s) => s.selectedZoneId);
  const setSelectedZoneId = useCartStore((s) => s.setSelectedZoneId);
  const showToast = useCartStore((s) => s.showToast);

  const [modalBox, setModalBox] = useState<CuratedBox | null>(null);
  const [zoneQuery, setZoneQuery] = useState("");
  const [zoneFeedback, setZoneFeedback] = useState<{
    covered: boolean;
    message: string;
  } | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  function handleCheckZone() {
    const trimmed = zoneQuery.trim();
    if (!trimmed) {
      setZoneFeedback({
        covered: false,
        message: "Please type an Abuja neighborhood name.",
      });
      return;
    }
    const lower = trimmed.toLowerCase();
    const ok = COVERED_ABUJA_AREAS.some(
      (area) => lower.includes(area) || area.includes(lower)
    );
    setZoneFeedback(
      ok
        ? {
            covered: true,
            message: `Great news! We deliver to "${trimmed}" every Saturday and Wednesday.`,
          }
        : {
            covered: false,
            message:
              "Outside launch zones. Call +234 707 994 9636 for custom bulk drop-off.",
          }
    );
  }

  return (
    <>
      {/* HERO SECTION */}
      <section className="bg-farm-hero text-farm-cream relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15">
                <span className="w-2 h-2 rounded-full bg-farm-turmeric" />
                <span className="text-xs font-bold tracking-[0.14em] uppercase text-farm-turmeric">
                  Abuja Weekly Farm-to-Door Harvest
                </span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight leading-[1.1] text-white">
                You plan it. We source it fresh.{" "}
                <span className="italic font-medium text-farm-turmeric">
                  Every week.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-farm-cream/85 leading-relaxed max-w-xl">
                Skip crowded markets and cold-room leftovers. Pick a curated
                farm box before Thursday 6:00 PM WAT for fresh Saturday delivery
                across Abuja.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <Link
                  href="/catalogue"
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-farm-cream text-farm-forest font-bold text-base hover:bg-white shadow-lg transition-all"
                >
                  <span>Explore Curated Boxes</span>
                  <ArrowUpRight className="w-5 h-5 text-farm-emerald" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white/10 text-white font-semibold text-base border border-white/20 hover:bg-white/15 transition-all"
                >
                  See How It Works
                </a>
              </div>

              <div className="pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-farm-sage/25 flex items-center justify-center text-farm-turmeric shrink-0">
                    <Sprout className="w-4 h-4" />
                  </div>
                  <span className="text-farm-cream/90 font-medium">
                    100% Farm-Fresh Sourcing
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-farm-sage/25 flex items-center justify-center text-farm-turmeric shrink-0">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                  <span className="text-farm-cream/90 font-medium">
                    4-Week Monthly Plans
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-farm-sage/25 flex items-center justify-center text-farm-turmeric shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <span className="text-farm-cream/90 font-medium">
                    Scheduled Abuja Delivery
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Curated Produce Box Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="rounded-3xl bg-farm-cream p-4 sm:p-5 text-farm-charcoal shadow-hero-card border border-white/20 relative z-10">
                <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-farm-mist">
                  <FallbackImage
                    src="https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=1000&q=85"
                    fallbackSrc="https://placehold.co/800x600/123524/FAF9F5?text=Farm+Rich+Abuja+Fresh+Harvest"
                    alt="Fresh ripe red tomatoes, tatashe bell peppers, scotch bonnet and Nigerian leafy greens"
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-farm-deep/80 via-farm-deep/15 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-farm-turmeric block">
                      Harvested Friday Morning
                    </span>
                    <p className="font-serif text-lg font-semibold leading-snug">
                      Nigerian Greens, Stew Base &amp; Prep Box
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 px-1">
                  <div>
                    <p className="text-xs text-farm-slate font-medium">
                      Ugu, Waterleaf, Tatashe, Atarodo &amp; Fruits
                    </p>
                    <p className="text-sm font-bold text-farm-forest mt-0.5">
                      Inspected, Washed &amp; Packed to Order
                    </p>
                  </div>
                  <Link
                    href="/catalogue"
                    className="px-4 py-2.5 rounded-xl bg-farm-mist text-farm-forest hover:bg-farm-forest hover:text-white text-xs font-bold transition-colors shrink-0"
                  >
                    View Boxes
                  </Link>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-farm-forest text-white shadow-xl border border-white/15 absolute -bottom-4 -right-3 z-20">
                <ShieldCheck className="w-4 h-4 text-farm-turmeric" />
                <span className="text-xs font-semibold">
                  Price Locked for All 4 Weeks
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE ABUJA DELIVERY WINDOWS STRIP */}
      <section className="relative z-20 -mt-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-[2rem] bg-white border border-farm-border shadow-editorial p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-farm-border/80">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-farm-mist border border-farm-sage/30">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-farm-emerald opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-farm-emerald" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-farm-emerald">
                  Live Abuja Slot Capacity
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-[28px] font-semibold text-farm-forest leading-tight">
                Next Available Delivery Windows
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <p className="text-xs sm:text-sm text-farm-slate max-w-sm">
                Pre-select your preferred weekly window below. Your chosen slot
                carries straight into checkout.
              </p>
              <Link
                href="/catalogue"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-farm-forest text-white text-xs font-bold hover:bg-farm-emerald transition-colors shrink-0 self-start sm:self-auto"
              >
                <span>Pick a Box</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <SlotCapacityStrip slots={slots} />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-farm-mist border border-farm-sage/30 text-[11px] font-bold uppercase tracking-[0.16em] text-farm-emerald">
              <Sprout className="w-3.5 h-3.5" />
              <span>Demand-Led Freshness</span>
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-farm-forest mt-3 leading-tight">
              How your weekly harvest moves from farm to kitchen.
            </h2>
            <p className="text-farm-slate text-sm sm:text-base mt-3 leading-relaxed">
              We do not hold perishable produce in cold rooms for days. Every
              box is sourced strictly after our Thursday 6:00 PM WAT cut-off and
              delivered fresh inside your scheduled Abuja window.
            </p>
          </div>

          <Link
            href="/catalogue"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-farm-border hover:border-farm-forest text-farm-forest text-sm font-bold shadow-2xs transition-all self-start lg:self-auto shrink-0"
          >
            <span>Start Building Your Box</span>
            <ArrowRight className="w-4 h-4 text-farm-emerald" />
          </Link>
        </div>

        {/* Connected 3-Step Journey Cards */}
        <div className="relative mt-12">
          {/* Desktop Flow Connector Line */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-14 left-[16%] right-[16%] border-t-2 border-dashed border-farm-sage/35 z-0"
          />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Step 01 */}
            <article className="group bg-white rounded-3xl p-7 border border-farm-border shadow-editorial hover:-translate-y-1 hover:border-farm-sage hover:shadow-lg transition-all duration-300 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-farm-forest text-farm-turmeric flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    <ShoppingBasket className="w-5 h-5" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-farm-cream border border-farm-border text-[10px] font-bold uppercase tracking-wider text-farm-slate">
                      Step 01
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="font-serif text-xl font-semibold text-farm-forest leading-snug">
                    Pick Your Curated Box &amp; Add-Ons
                  </h3>
                  <p className="text-farm-slate text-sm leading-relaxed mt-2.5">
                    Select a ready-made Nigerian produce box (FM1 to FM4),
                    inspect every itemized quantity upfront, and attach optional
                    extras for Week 1 or all 4 weeks.
                  </p>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-farm-mist/75 border border-farm-sage/25 flex items-center gap-2 text-xs font-semibold text-farm-forest">
                <CheckCircle2 className="w-4 h-4 text-farm-emerald shrink-0" />
                <span>Full itemized transparency before payment</span>
              </div>
            </article>

            {/* Step 02 */}
            <article className="group bg-white rounded-3xl p-7 border border-farm-border shadow-editorial hover:-translate-y-1 hover:border-farm-sage hover:shadow-lg transition-all duration-300 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-farm-emerald text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    <CalendarCheck className="w-5 h-5" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-farm-terracottaTint text-[10px] font-extrabold uppercase tracking-wider text-farm-terracotta">
                      Before Thu 6PM
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-farm-cream border border-farm-border text-[10px] font-bold uppercase tracking-wider text-farm-slate">
                      Step 02
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="font-serif text-xl font-semibold text-farm-forest leading-snug">
                    Lock Weekly or 4-Week Schedule
                  </h3>
                  <p className="text-farm-slate text-sm leading-relaxed mt-2.5">
                    Order a single scheduled drop or subscribe upfront for 4
                    consecutive weekly deliveries with 8% savings. Checkout
                    before Thursday at 6:00 PM WAT to reserve your slot.
                  </p>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-farm-mist/75 border border-farm-sage/25 flex items-center gap-2 text-xs font-semibold text-farm-forest">
                <CheckCircle2 className="w-4 h-4 text-farm-emerald shrink-0" />
                <span>4 weekly schedules &amp; locked prices auto-created</span>
              </div>
            </article>

            {/* Step 03 */}
            <article className="group bg-white rounded-3xl p-7 border border-farm-border shadow-editorial hover:-translate-y-1 hover:border-farm-sage hover:shadow-lg transition-all duration-300 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-farm-turmeric text-farm-deep flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-farm-mist text-[10px] font-extrabold uppercase tracking-wider text-farm-emerald">
                      Sat &amp; Wed Drops
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-farm-cream border border-farm-border text-[10px] font-bold uppercase tracking-wider text-farm-slate">
                      Step 03
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="font-serif text-xl font-semibold text-farm-forest leading-snug">
                    Fresh Sourcing &amp; Doorstep Drop
                  </h3>
                  <p className="text-farm-slate text-sm leading-relaxed mt-2.5">
                    Our Abuja procurement team sources your exact produce Friday
                    morning, washes and chops prep greens cleanly, and
                    dispatches within your capped delivery window.
                  </p>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-farm-mist/75 border border-farm-sage/25 flex items-center gap-2 text-xs font-semibold text-farm-forest">
                <CheckCircle2 className="w-4 h-4 text-farm-emerald shrink-0" />
                <span>Punctual capped-capacity Abuja delivery windows</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* FEATURED CURATED BOXES SHOWCASE */}
      <section
        id="curated-boxes"
        className="scroll-mt-24 py-16 sm:py-24 bg-farm-glow border-y border-farm-border/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-farm-sage">
                Curated Harvest Boxes
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-farm-forest mt-2 leading-tight">
                Thoughtfully packed for Nigerian kitchens.
              </h2>
              <p className="text-farm-slate text-base mt-3">
                Inspect every item inside before you order. Need extras? Add
                chopped Ugu, stew base packs, or sweet pineapples for Week 1 or
                all 4 weeks.
              </p>
            </div>

            <div className="bg-white p-1.5 rounded-2xl border border-farm-border shadow-sm inline-flex self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setPlanType("FOUR_WEEK_MONTHLY")}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center gap-2 ${
                  planType === "FOUR_WEEK_MONTHLY"
                    ? "font-bold bg-farm-forest text-white shadow-sm"
                    : "font-semibold text-farm-slate hover:text-farm-forest"
                }`}
              >
                <span>4-Week Monthly Plan</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-farm-turmeric text-farm-deep font-extrabold">
                  Save 8%
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPlanType("ONE_TIME_WEEKLY")}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-all ${
                  planType === "ONE_TIME_WEEKLY"
                    ? "font-bold bg-farm-forest text-white shadow-sm"
                    : "font-semibold text-farm-slate hover:text-farm-forest"
                }`}
              >
                One-Time Weekly Box
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {boxes.slice(0, 3).map((box) => (
              <CuratedBoxCard
                key={box.id}
                box={box}
                planType={planType}
                variant="landing"
                onCustomize={setModalBox}
              />
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white border border-farm-forest text-farm-forest font-bold text-sm hover:bg-farm-forest hover:text-white transition-all shadow-xs"
            >
              <span>Browse Full Produce Catalogue &amp; Individual Packs</span>
              <span>&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ABUJA SOCIAL PROOF & FRESHNESS GUARANTEE */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="relative overflow-hidden rounded-[2rem] bg-farm-hero text-farm-cream border border-farm-forest/30 shadow-hero-card mb-14">
          {/* Subtle botanical ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-farm-turmeric/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-farm-sage/20 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-7 sm:p-10 lg:p-12 items-center">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-farm-turmeric text-[11px] font-bold uppercase tracking-[0.14em]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Our Ironclad Commitment</span>
              </div>

              <h3 className="font-serif text-3xl sm:text-4xl font-semibold text-white leading-[1.15]">
                100% Farm-Fresh Guarantee &amp;{" "}
                <span className="italic font-medium text-farm-turmeric">
                  Customer-Approved
                </span>{" "}
                Substitutions.
              </h3>

              <p className="text-sm sm:text-base text-farm-cream/85 leading-relaxed max-w-2xl">
                Every bunch of Ugu, basket of Tatashe, and cut veggie pack is
                hand-inspected at our Abuja hub before dispatch.{" "}
                <strong className="text-white font-semibold">
                  Farm Rich never swaps an item in your confirmed box without
                  your explicit approval.
                </strong>{" "}
                If a seasonal crop falls short on harvest morning, you choose an
                equal-value alternative or receive an automatic refund.
              </p>

              <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-semibold text-farm-cream/90">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-farm-turmeric shrink-0" />
                  <span>Abuja Hub Quality Check</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-farm-turmeric shrink-0" />
                  <span>Locked Itemized Receipts</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-farm-turmeric shrink-0" />
                  <span>Zero Cold-Room Leftovers</span>
                </span>
              </div>
            </div>

            {/* Right 3-Pillar Commitment Stack */}
            <div className="lg:col-span-5 space-y-3.5">
              <div className="p-4 sm:p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-farm-turmeric/20 border border-farm-turmeric/30 text-farm-turmeric flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-serif text-base font-semibold text-white">
                    Zero Silent Swaps
                  </p>
                  <p className="text-xs text-farm-cream/80 mt-1 leading-relaxed">
                    Your preference (call to approve or auto-refund) is printed on
                    every Abuja packing slip.
                  </p>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-farm-sage/25 border border-farm-sage/40 text-farm-turmeric flex items-center justify-center shrink-0">
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-serif text-base font-semibold text-white">
                    Hygienic Wash &amp; Seal
                  </p>
                  <p className="text-xs text-farm-cream/80 mt-1 leading-relaxed">
                    Sand-free leafy greens and prep veggies cleaned, chopped,
                    and sealed fresh for Saturday morning.
                  </p>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 text-farm-turmeric flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-serif text-base font-semibold text-white">
                    4-Week Price Lock Guarantee
                  </p>
                  <p className="text-xs text-farm-cream/80 mt-1 leading-relaxed">
                    Unit prices lock at checkout, even if Wuse or Garki market
                    rates spike mid-month.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Animated Abuja Testimonials Marquee */}
        <TestimonialsMarquee />
      </section>

      {/* ABUJA DELIVERY ZONES & WEEKLY RHYTHM */}
      <section
        id="delivery-zones"
        className="scroll-mt-24 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="rounded-[2rem] bg-white border border-farm-border shadow-editorial overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Interactive Abuja Zone Selector + Neighborhood Checker */}
            <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 space-y-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-farm-terracottaTint text-farm-terracotta text-xs font-bold">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Scheduled Abuja Logistics</span>
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-farm-forest leading-tight">
                  Reliable weekly delivery windows across Abuja.
                </h2>
                <p className="text-farm-slate text-sm sm:text-base leading-relaxed">
                  Every Abuja zone has capped slot capacities so dispatch riders
                  stay punctual. Tap your district to see your per-drop rate and
                  pre-select it for checkout.
                </p>
              </div>

              {/* Clickable Abuja Launch Zones with Per-Drop Fees */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-farm-forest">
                    Active Launch Zones &amp; Per-Drop Fees
                  </span>
                  <span className="text-[11px] font-semibold text-farm-emerald">
                    Tap to pre-select
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {zones.map((zone) => {
                    const active = selectedZoneId === zone.id;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() => {
                          setSelectedZoneId(zone.id);
                          setZoneFeedback({
                            covered: true,
                            message: `${zone.name} selected (${formatKoboToNaira(
                              zone.deliveryFeeKobo
                            )} per drop). Saved for your checkout.`,
                          });
                          showToast(
                            `Abuja zone set to ${zone.name} (${formatKoboToNaira(
                              zone.deliveryFeeKobo
                            )}/drop).`
                          );
                        }}
                        className={`p-3.5 rounded-2xl text-left border transition-all flex flex-col justify-between gap-1.5 ${
                          active
                            ? "bg-farm-mist border-2 border-farm-emerald shadow-2xs"
                            : "bg-farm-cream/60 border-farm-border hover:border-farm-sage"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="text-xs font-bold text-farm-forest truncate">
                            {zone.name}
                          </span>
                          <span
                            className={`text-xs font-extrabold shrink-0 ${
                              active ? "text-farm-emerald" : "text-farm-forest"
                            }`}
                          >
                            {formatKoboToNaira(zone.deliveryFeeKobo)}
                          </span>
                        </div>
                        <span className="text-[10px] font-medium text-farm-slate truncate">
                          {zone.tierName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Search Other Abuja Neighborhoods */}
              <div className="pt-2 border-t border-farm-border/80 space-y-2.5">
                <label
                  htmlFor="zone-input"
                  className="block text-xs font-bold uppercase tracking-wider text-farm-forest"
                >
                  Check Another Abuja Neighborhood
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="zone-input"
                      type="text"
                      value={zoneQuery}
                      onChange={(e) => setZoneQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleCheckZone();
                      }}
                      placeholder="e.g. Guzape, Lokogoma, Kubwa, Utako..."
                      className="w-full min-h-[44px] pl-10 pr-4 py-3 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckZone}
                    className="px-6 py-3 rounded-xl bg-farm-cta text-white text-sm font-bold shadow-sm shrink-0"
                  >
                    Check Coverage
                  </button>
                </div>

                {zoneFeedback && (
                  <div
                    role="status"
                    className={`p-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                      zoneFeedback.covered
                        ? "bg-farm-mist/80 border-farm-sage/40 text-farm-emerald"
                        : "bg-farm-terracottaTint border-farm-terracotta/30 text-farm-terracotta"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{zoneFeedback.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Editorial Weekly Operating Rhythm Timeline */}
            <div className="lg:col-span-5 bg-farm-mist/75 border-t lg:border-t-0 lg:border-l border-farm-border p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-farm-sage">
                  Harvest-to-Door Cadence
                </span>
                <h3 className="font-serif text-2xl font-semibold text-farm-forest">
                  Weekly Operating Rhythm
                </h3>
                <p className="text-xs text-farm-slate">
                  Every cycle runs strictly on Africa/Lagos (WAT) server time.
                </p>
              </div>

              <ol className="relative space-y-3.5 before:content-[''] before:absolute before:left-[19px] before:top-5 before:bottom-5 before:w-px before:bg-farm-sage/35">
                <li className="relative pl-12">
                  <span className="absolute left-0 top-3 w-10 h-10 rounded-xl bg-farm-terracotta text-white flex items-center justify-center shadow-xs">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div className="p-4 rounded-2xl bg-white border border-farm-border shadow-2xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-farm-terracotta block">
                      Order Cut-Off
                    </span>
                    <p className="font-serif text-base sm:text-lg font-semibold text-farm-forest mt-0.5">
                      Thursday, 6:00 PM WAT
                    </p>
                    <p className="text-xs text-farm-slate mt-0.5">
                      Orders lock so our team procures exact confirmed quantities.
                    </p>
                  </div>
                </li>

                <li className="relative pl-12">
                  <span className="absolute left-0 top-3 w-10 h-10 rounded-xl bg-farm-emerald text-white flex items-center justify-center shadow-xs">
                    <Sprout className="w-4 h-4" />
                  </span>
                  <div className="p-4 rounded-2xl bg-white border border-farm-border shadow-2xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-farm-emerald block">
                      Farm Sourcing &amp; Prep
                    </span>
                    <p className="font-serif text-base sm:text-lg font-semibold text-farm-forest mt-0.5">
                      Friday Harvest &amp; Wash
                    </p>
                    <p className="text-xs text-farm-slate mt-0.5">
                      Produce inspected, cleaned, chopped, and sealed fresh.
                    </p>
                  </div>
                </li>

                <li className="relative pl-12">
                  <span className="absolute left-0 top-3 w-10 h-10 rounded-xl bg-farm-forest text-farm-turmeric flex items-center justify-center shadow-xs">
                    <Truck className="w-4 h-4" />
                  </span>
                  <div className="p-4 rounded-2xl bg-white border border-farm-border shadow-2xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-farm-forest block">
                      Saturday Delivery Windows
                    </span>
                    <p className="font-serif text-base sm:text-lg font-semibold text-farm-forest mt-0.5">
                      8:00 AM to 12:00 PM &bull; 1:00 PM to 5:00 PM
                    </p>
                    <p className="text-xs text-farm-slate mt-0.5">
                      Primary weekend doorstep drops across all Abuja zones.
                    </p>
                  </div>
                </li>

                <li className="relative pl-12">
                  <span className="absolute left-0 top-3 w-10 h-10 rounded-xl bg-white border border-farm-sage/40 text-farm-emerald flex items-center justify-center shadow-2xs">
                    <CalendarCheck className="w-4 h-4" />
                  </span>
                  <div className="p-4 rounded-2xl bg-white border border-farm-border shadow-2xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-farm-emerald block">
                      Mid-Week Restock Drop
                    </span>
                    <p className="font-serif text-base sm:text-lg font-semibold text-farm-forest mt-0.5">
                      Wednesday, 9:00 AM to 1:00 PM
                    </p>
                    <p className="text-xs text-farm-slate mt-0.5">
                      Optional mid-week window for capped Abuja capacity slots.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION */}
      <section
        id="faqs"
        className="scroll-mt-24 py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto"
      >
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-farm-sage">
            Clear Answers
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-farm-forest mt-2">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-4">
          {FAQS_DATA.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={faq.q}
                className="rounded-2xl bg-white border border-farm-border overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-serif text-base sm:text-lg font-semibold text-farm-forest"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-farm-emerald shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-2 text-sm text-farm-slate leading-relaxed border-t border-farm-border/50">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <BoxCustomizeModal
        box={modalBox}
        individualItems={individualItems}
        onClose={() => setModalBox(null)}
      />
    </>
  );
}
