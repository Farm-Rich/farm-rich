"use client";

import type { DeliverySlot } from "@/lib/catalogData";
import { getUpcomingCycleDates } from "@/lib/format";

interface FulfilmentTimelineProps {
  slot: DeliverySlot;
}

export function FulfilmentTimeline({ slot }: FulfilmentTimelineProps) {
  const upcomingDates = getUpcomingCycleDates(slot.dayOfWeek, 4);

  return (
    <div className="rounded-2xl bg-farm-mist border border-farm-sage/35 p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <h3 className="text-xs sm:text-sm font-bold text-farm-forest">
          4-Week Fulfilment Timeline (Locked Automatically)
        </h3>
        <span className="px-2.5 py-0.5 rounded-full bg-white text-farm-emerald border border-farm-border text-[11px] font-bold self-start sm:self-auto">
          4 Separate Deliveries
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {upcomingDates.map((item, idx) => (
          <div
            key={item.isoDate}
            className="p-3 rounded-xl bg-white border border-farm-border shadow-2xs"
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-farm-emerald block">
              Week {idx + 1}
            </span>
            <span className="text-xs font-bold text-farm-forest block mt-1">
              {item.label}
            </span>
            <span className="text-[10px] text-farm-slate block mt-0.5">
              {slot.timeWindow}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
