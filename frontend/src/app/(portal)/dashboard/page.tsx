"use client";

import Link from "next/link";
import {
  ChevronRight,
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { ABUJA_ZONES, CURATED_BOXES } from "@/lib/catalogData";
import { formatKoboToNaira } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { SubscriptionProgressCard } from "@/components/portal/SubscriptionProgressCard";
import { FallbackImage } from "@/components/ui/FallbackImage";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardOverviewPage() {
  const user = useAuthStore((s) => s.user);
  const orders = useAuthStore((s) => s.orders);
  const savedAddresses = useAuthStore((s) => s.savedAddresses);
  const quickAddBox = useCartStore((s) => s.quickAddBox);
  const setPlanType = useCartStore((s) => s.setPlanType);

  const firstName = user?.fullName.split(" ")[0] || "there";
  const allInstances = orders.flatMap((o) => o.fulfilmentInstances);
  const nextScheduled = allInstances.find((i) => i.status === "SCHEDULED");

  // Surface active plans first, capped to 2 so Overview stays calm
  const prioritizedOrders = [...orders]
    .sort((a, b) => {
      const aActive = a.fulfilmentInstances.some(
        (i) => i.status === "SCHEDULED" || i.status === "PAUSED"
      );
      const bActive = b.fulfilmentInstances.some(
        (i) => i.status === "SCHEDULED" || i.status === "PAUSED"
      );
      if (aActive !== bActive) return aActive ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 2);

  const defaultAddress =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;
  const defaultZone = defaultAddress
    ? ABUJA_ZONES.find((z) => z.id === defaultAddress.zoneId)
    : null;

  const substitutionLabel =
    user?.defaultSubstitutionPreference === "AUTO_REFUND"
      ? "Auto-refund unavailable items"
      : "Call to approve seasonal swaps";

  return (
    <div className="space-y-8">
      {/* Single Focal Surface: Greeting + Next Harvest Ticket */}
      <section className="rounded-3xl bg-farm-forest text-white border border-farm-deep/40 p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white leading-tight">
              {getTimeGreeting()}, {firstName}.
            </h2>
            <p className="text-sm text-farm-cream/80 leading-relaxed max-w-lg">
              {nextScheduled
                ? `Your next Abuja harvest arrives ${nextScheduled.scheduledDateLabel}. Free slot edits and pauses stay open until Thursday at 6:00 PM WAT.`
                : "This week's Abuja harvest window is open. Reserve a curated box before Thursday at 6:00 PM WAT for fresh Saturday delivery."}
            </p>

            {!nextScheduled && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/catalogue"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-farm-cream text-farm-forest font-bold text-sm hover:bg-white transition-colors"
                >
                  <span>Browse curated boxes</span>
                </Link>
                {!defaultAddress && (
                  <Link
                    href="/dashboard/addresses"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/20 text-farm-cream font-semibold text-sm hover:bg-white/10 transition-colors"
                  >
                    <span>Add Abuja address</span>
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Right Side: Tactile Next Harvest Ticket (when scheduled) or Quiet Weekly Rhythm */}
          <div className="lg:col-span-5">
            {nextScheduled ? (
              <div className="p-5 rounded-2xl bg-farm-deep/65 border border-white/15 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-farm-turmeric">
                    Next scheduled delivery
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-farm-cream font-semibold">
                    Week {nextScheduled.weekNumber}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="font-serif text-2xl font-semibold text-white leading-tight">
                    {nextScheduled.scheduledDateLabel}
                  </p>
                  <p className="text-xs text-farm-cream/80 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-farm-turmeric shrink-0" />
                    <span>{nextScheduled.slotLabel}</span>
                  </p>
                  <p className="text-xs text-farm-cream/75 flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-farm-turmeric shrink-0" />
                    <span className="truncate">
                      {nextScheduled.zoneName}, {nextScheduled.streetAddress}
                    </span>
                  </p>
                </div>

                <Link
                  href="/dashboard/deliveries"
                  className="w-full py-2.5 px-3.5 rounded-xl bg-farm-cream text-farm-forest hover:bg-white text-xs font-bold flex items-center justify-between transition-colors"
                >
                  <span>Manage slot or pause week</span>
                  <ChevronRight className="w-4 h-4 text-farm-emerald" />
                </Link>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-farm-deep/55 border border-white/12 space-y-2.5 text-xs text-farm-cream/85">
                <p className="font-serif text-base font-semibold text-white">
                  How weekly harvest works
                </p>
                <p className="leading-relaxed">
                  Orders lock every Thursday at 6:00 PM WAT. Produce is
                  harvested Friday morning and delivered across Abuja on
                  Saturday or Wednesday morning.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Primary Body: Active Plans (capped at 2) OR Clean Curated Box Starter */}
      {prioritizedOrders.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-farm-forest">
              Active harvest plans
            </h3>
            <Link
              href="/dashboard/orders"
              className="text-xs font-bold text-farm-emerald hover:underline"
            >
              View all orders ({orders.length})
            </Link>
          </div>

          <div className="space-y-4">
            {prioritizedOrders.map((order) => (
              <SubscriptionProgressCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-farm-forest">
                Start with a signature box
              </h3>
              <p className="text-xs sm:text-sm text-farm-slate mt-0.5">
                Lock in a 4-week harvest plan to save 8% and protect against
                weekly market swings.
              </p>
            </div>
            <Link
              href="/catalogue"
              className="text-xs font-bold text-farm-emerald hover:underline shrink-0"
            >
              See all boxes
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CURATED_BOXES.slice(0, 2).map((box) => (
              <div
                key={box.id}
                className="rounded-2xl bg-white border border-farm-border p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="relative w-24 h-20 rounded-xl overflow-hidden bg-farm-mist border border-farm-border shrink-0">
                    <FallbackImage
                      src={box.imageUrl}
                      fallbackSrc={box.fallbackImageUrl}
                      alt={box.name}
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-farm-emerald">
                        Box {box.code}
                      </span>
                      {box.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-farm-mist text-farm-forest text-[11px] font-semibold">
                          {box.badge}
                        </span>
                      )}
                    </div>
                    <h4 className="font-serif text-lg font-semibold text-farm-forest leading-snug">
                      {box.name}
                    </h4>
                    <p className="text-xs text-farm-slate line-clamp-2">
                      {box.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-farm-border flex items-center justify-between gap-3">
                  <div>
                    <p className="font-serif text-lg font-bold text-farm-forest tabular-nums leading-none">
                      {formatKoboToNaira(box.monthlyPriceKobo)}
                    </p>
                    <span className="text-[11px] text-farm-slate">
                      4 weeks (8% off) or{" "}
                      {formatKoboToNaira(box.weeklyPriceKobo)}/wk
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPlanType("FOUR_WEEK_MONTHLY");
                      quickAddBox(box.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-farm-cta text-white text-xs font-bold shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add 4-week box</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quiet Account Quick Bar (Hairline-Divided, No Heavy Duplicate Cards) */}
      <section className="rounded-2xl bg-white border border-farm-border divide-y sm:divide-y-0 sm:divide-x divide-farm-border grid grid-cols-1 sm:grid-cols-2">
        <Link
          href="/dashboard/addresses"
          className="p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-farm-cream/50 transition-colors rounded-t-2xl sm:rounded-l-2xl sm:rounded-tr-none"
        >
          <div className="flex items-start gap-3 min-w-0">
            <MapPin className="w-4 h-4 text-farm-emerald shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-farm-slate">
                Default Abuja address
              </p>
              <p className="text-sm font-semibold text-farm-forest truncate mt-0.5">
                {defaultAddress
                  ? `${defaultAddress.label}${
                      defaultZone ? ` (${defaultZone.name})` : ""
                    }`
                  : "No address saved yet"}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-farm-slate shrink-0" />
        </Link>

        <Link
          href="/dashboard/profile"
          className="p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-farm-cream/50 transition-colors rounded-b-2xl sm:rounded-r-2xl sm:rounded-bl-none"
        >
          <div className="flex items-start gap-3 min-w-0">
            <ShieldCheck className="w-4 h-4 text-farm-emerald shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-farm-slate">
                Seasonal swap preference
              </p>
              <p className="text-sm font-semibold text-farm-forest truncate mt-0.5">
                {substitutionLabel}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-farm-slate shrink-0" />
        </Link>
      </section>
    </div>
  );
}
