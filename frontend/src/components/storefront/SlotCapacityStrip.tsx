"use client";

import { Calendar, CheckCircle2, Clock, Lock } from "lucide-react";
import { DELIVERY_SLOTS, type DeliverySlot } from "@/lib/catalogData";
import { getUpcomingCycleDates } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";

interface SlotCapacityStripProps {
  slots?: DeliverySlot[];
}

export function SlotCapacityStrip({
  slots = DELIVERY_SLOTS,
}: SlotCapacityStripProps) {
  const selectedSlotId = useCartStore((s) => s.selectedSlotId);
  const setSelectedSlotId = useCartStore((s) => s.setSelectedSlotId);
  const showToast = useCartStore((s) => s.showToast);

  function handleSelect(slot: DeliverySlot) {
    if (slot.status === "full") return;
    setSelectedSlotId(slot.id);
    showToast(`Delivery window set to ${slot.dayLabel} (${slot.timeWindow}).`);
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
      {slots.map((slot) => {
        const isFull = slot.status === "full";
        const isSelected = selectedSlotId === slot.id && !isFull;
        const isLow = !isFull && slot.slotsLeft <= 5;
        const bookedCount = Math.max(0, slot.maxCapacity - slot.slotsLeft);
        const fillPercent = Math.min(
          100,
          Math.round((bookedCount / Math.max(1, slot.maxCapacity)) * 100)
        );
        const nextDate = getUpcomingCycleDates(slot.dayOfWeek, 1)[0];

        if (isFull) {
          return (
            <div
              key={slot.id}
              aria-disabled="true"
              className="p-5 rounded-2xl bg-farm-cream/75 border border-farm-border opacity-80 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-farm-slate">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {slot.dayLabel} &bull; {nextDate.label}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-farm-terracottaTint text-farm-terracotta text-[11px] font-extrabold shrink-0">
                    <Lock className="w-3 h-3" />
                    <span>Slot Full</span>
                  </span>
                </div>

                <div>
                  <p className="font-serif text-lg sm:text-xl font-semibold text-farm-slate line-through">
                    {slot.timeWindow}
                  </p>
                  <p className="text-xs text-farm-slate mt-0.5">{slot.note}</p>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-farm-border/70">
                <div className="flex items-center justify-between text-[11px] font-semibold text-farm-slate">
                  <span>Capacity Reached</span>
                  <span>100% Booked</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-farm-border overflow-hidden">
                  <div className="h-full w-full rounded-full bg-farm-terracotta/70" />
                </div>
              </div>
            </div>
          );
        }

        return (
          <button
            key={slot.id}
            type="button"
            onClick={() => handleSelect(slot)}
            aria-pressed={isSelected}
            className={`group text-left p-5 rounded-2xl transition-all duration-200 flex flex-col justify-between gap-4 ${
              isSelected
                ? "bg-farm-mist border-2 border-farm-emerald shadow-sm"
                : "bg-farm-cream/60 border border-farm-border hover:border-farm-sage hover:bg-white hover:shadow-xs"
            }`}
          >
            <div className="space-y-2.5 w-full">
              <div className="flex items-center justify-between gap-2 w-full">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                    isSelected ? "text-farm-emerald" : "text-farm-forest"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    {slot.dayLabel} &bull; {nextDate.label}
                  </span>
                </span>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${
                    isLow
                      ? "bg-farm-terracottaTint text-farm-terracotta border border-farm-terracotta/25"
                      : "bg-white text-farm-emerald border border-farm-border"
                  }`}
                >
                  {slot.slotsLeft} slots left
                </span>
              </div>

              <div>
                <p className="font-serif text-lg sm:text-xl font-semibold text-farm-forest flex items-center gap-2">
                  <Clock className="w-4 h-4 text-farm-emerald shrink-0" />
                  <span>{slot.timeWindow}</span>
                </p>
                <p className="text-xs text-farm-slate mt-1">{slot.note}</p>
              </div>
            </div>

            <div className="w-full space-y-2 pt-2.5 border-t border-farm-border/70">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-farm-slate">
                  {bookedCount} of {slot.maxCapacity} reserved
                </span>
                {isSelected ? (
                  <span className="inline-flex items-center gap-1 font-bold text-farm-emerald">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Selected</span>
                  </span>
                ) : (
                  <span className="text-farm-forest group-hover:text-farm-emerald font-bold">
                    Select Window
                  </span>
                )}
              </div>
              <div className="h-1.5 w-full rounded-full bg-white border border-farm-border/70 overflow-hidden">
                <div
                  style={{ width: `${fillPercent}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    isLow ? "bg-farm-turmeric" : "bg-farm-emerald"
                  }`}
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
