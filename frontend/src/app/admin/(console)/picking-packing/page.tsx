"use client";

import { useMemo, useState } from "react";
import { useAdminStore } from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";
import { ConsolidatedPickingTable } from "@/components/admin/ConsolidatedPickingTable";
import { PackingSlipPrintView } from "@/components/admin/PackingSlipPrintView";

type ViewMode = "PICKING" | "SLIPS";

export default function AdminPickingPackingPage() {
  const opsOrders = useAdminStore((s) => s.opsOrders);
  const slots = useAdminStore((s) => s.slots);
  const customerOrders = useAuthStore((s) => s.orders);

  const [viewMode, setViewMode] = useState<ViewMode>("PICKING");
  const [slotFilter, setSlotFilter] = useState("ALL");

  const activePaidOrders = useMemo(() => {
    return [...customerOrders, ...opsOrders].filter((ord) => {
      if (ord.status !== "PAID") return false;
      if (slotFilter !== "ALL" && ord.slotId !== slotFilter) return false;
      const w1 = ord.fulfilmentInstances[0];
      return !w1 || w1.status !== "PAUSED";
    });
  }, [customerOrders, opsOrders, slotFilter]);

  return (
    <div className="space-y-6">
      {/* Mode Toggle + Window Filter */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-white border border-farm-border self-start">
          <button
            type="button"
            aria-pressed={viewMode === "PICKING"}
            onClick={() => setViewMode("PICKING")}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              viewMode === "PICKING"
                ? "bg-farm-forest text-white"
                : "text-farm-slate hover:text-farm-forest"
            }`}
          >
            Market Shopping List
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "SLIPS"}
            onClick={() => setViewMode("SLIPS")}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              viewMode === "SLIPS"
                ? "bg-farm-forest text-white"
                : "text-farm-slate hover:text-farm-forest"
            }`}
          >
            Packing Slips ({activePaidOrders.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="pick-slot-filter"
            className="text-xs font-semibold text-farm-slate"
          >
            Cycle window:
          </label>
          <select
            id="pick-slot-filter"
            value={slotFilter}
            onChange={(e) => setSlotFilter(e.target.value)}
            className="min-h-[42px] px-3 py-1.5 rounded-xl bg-white border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald"
          >
            <option value="ALL">All active windows</option>
            {slots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.dayLabel} ({s.timeWindow})
              </option>
            ))}
          </select>
        </div>
      </div>

      {viewMode === "PICKING" ? (
        <ConsolidatedPickingTable orders={activePaidOrders} />
      ) : (
        <PackingSlipPrintView orders={activePaidOrders} />
      )}
    </div>
  );
}
