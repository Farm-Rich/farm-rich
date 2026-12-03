"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Clock } from "lucide-react";
import { getUpcomingCycleDates } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { FulfilmentInstanceRow } from "@/components/portal/FulfilmentInstanceRow";

type FilterTab = "ALL" | "SCHEDULED" | "PAUSED" | "DELIVERED";

export default function DashboardDeliveriesPage() {
  const orders = useAuthStore((s) => s.orders);
  const [filter, setFilter] = useState<FilterTab>("ALL");

  const allInstances = orders.flatMap((order) =>
    order.fulfilmentInstances.map((instance) => ({
      orderId: order.id,
      orderRef: order.orderRef,
      boxName:
        order.items[0]?.productNameSnapshot || "Curated Abuja Harvest Box",
      totalWeeks: order.fulfilmentInstances.length,
      instance,
    }))
  );

  const scheduledCount = allInstances.filter(
    (e) => e.instance.status === "SCHEDULED"
  ).length;
  const pausedCount = allInstances.filter(
    (e) => e.instance.status === "PAUSED"
  ).length;
  const deliveredCount = allInstances.filter(
    (e) => e.instance.status === "DELIVERED"
  ).length;

  const visibleInstances = allInstances.filter((entry) => {
    if (filter === "ALL") return true;
    return entry.instance.status === filter;
  });

  const sampleCycleDates = getUpcomingCycleDates("SATURDAY", 4);

  return (
    <div className="space-y-6">
      {/* Quiet Cut-Off Rule Strip (No Duplicate Live Countdown or Duplicate Metric Boxes) */}
      <div className="rounded-2xl bg-farm-mist/70 border border-farm-sage/25 px-4 py-3.5 flex items-start sm:items-center gap-3 text-xs sm:text-sm text-farm-forest">
        <Clock className="w-4 h-4 text-farm-emerald shrink-0 mt-0.5 sm:mt-0" />
        <p className="leading-relaxed">
          Free delivery window changes, address swaps, and weekly pauses stay
          open until <strong>Thursday at 6:00 PM WAT</strong>.
        </p>
      </div>

      {/* Filter Bar (Only when deliveries exist) */}
      {allInstances.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "ALL", label: "All drops", count: allInstances.length },
                { id: "SCHEDULED", label: "Scheduled", count: scheduledCount },
                { id: "PAUSED", label: "Paused", count: pausedCount },
                { id: "DELIVERED", label: "Delivered", count: deliveredCount },
              ] as { id: FilterTab; label: string; count: number }[]
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-farm-forest text-white"
                      : "bg-white border border-farm-border text-farm-slate hover:text-farm-forest hover:border-farm-sage"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                      active
                        ? "bg-white/20 text-farm-turmeric"
                        : "bg-farm-cream text-farm-forest"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <Link
            href="/catalogue"
            className="text-xs font-bold text-farm-emerald hover:underline"
          >
            Add another box
          </Link>
        </div>
      )}

      {/* Delivery Schedule List or Clean Empty State Preview */}
      {allInstances.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-7 sm:p-9 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-farm-border">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-farm-emerald">
                <CalendarClock className="w-4 h-4" />
                <span>No deliveries scheduled yet</span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-farm-forest">
                How your 4-week Abuja schedule works
              </h2>
              <p className="text-sm text-farm-slate leading-relaxed">
                When you subscribe to a curated box, we create four separate
                weekly delivery cards here so you can pause, move slots, or
                switch addresses for any individual week.
              </p>
            </div>
            <Link
              href="/catalogue"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-farm-cta text-white text-sm font-bold self-start md:self-auto shrink-0"
            >
              Pick a curated box
            </Link>
          </div>

          {/* 4-Week Cycle Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {sampleCycleDates.map((d, idx) => (
              <div
                key={d.isoDate}
                className="p-4 rounded-xl bg-farm-cream/70 border border-dashed border-farm-sage/45 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-farm-forest">
                    Week {idx + 1} of 4
                  </span>
                  <span className="text-[11px] text-farm-slate">Sample</span>
                </div>
                <p className="font-serif text-base font-semibold text-farm-forest">
                  {d.label}
                </p>
                <p className="text-xs text-farm-slate">8:00 AM to 12:00 PM</p>
              </div>
            ))}
          </div>
        </div>
      ) : visibleInstances.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-10 text-center space-y-3">
          <h2 className="font-serif text-xl font-semibold text-farm-forest">
            No deliveries in this view
          </h2>
          <p className="text-sm text-farm-slate">
            Switch back to All drops to view your complete weekly schedule.
          </p>
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className="px-5 py-2.5 rounded-xl bg-farm-forest text-white text-xs font-bold"
          >
            Show all drops
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleInstances.map((entry) => (
            <FulfilmentInstanceRow
              key={entry.instance.id}
              orderId={entry.orderId}
              orderRef={entry.orderRef}
              boxName={entry.boxName}
              totalWeeks={entry.totalWeeks}
              instance={entry.instance}
            />
          ))}
        </div>
      )}
    </div>
  );
}
