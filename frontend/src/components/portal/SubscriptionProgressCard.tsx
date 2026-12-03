"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import type { CustomerOrder } from "@/lib/catalogData";
import { formatKoboToNaira } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";

interface SubscriptionProgressCardProps {
  order: CustomerOrder;
}

const STATUS_BADGE_MAP: Record<string, string> = {
  DELIVERED: "bg-farm-forest text-white",
  OUT_FOR_DELIVERY: "bg-farm-turmeric text-farm-deep",
  PACKED: "bg-farm-emerald text-white",
  LOCKED_FOR_PROCUREMENT: "bg-farm-terracottaTint text-farm-terracotta",
  SCHEDULED: "bg-farm-mist text-farm-emerald",
  PAUSED: "bg-farm-turmeric/25 text-farm-deep",
  FAILED: "bg-farm-terracotta text-white",
};

const STATUS_LABEL_MAP: Record<string, string> = {
  DELIVERED: "Delivered",
  OUT_FOR_DELIVERY: "Out for delivery",
  PACKED: "Packed",
  LOCKED_FOR_PROCUREMENT: "Locked",
  SCHEDULED: "Scheduled",
  PAUSED: "Paused",
  FAILED: "Failed",
};

export function SubscriptionProgressCard({
  order,
}: SubscriptionProgressCardProps) {
  const quickAddBox = useCartStore((s) => s.quickAddBox);
  const setPlanType = useCartStore((s) => s.setPlanType);

  const deliveredCount = order.fulfilmentInstances.filter(
    (i) => i.status === "DELIVERED"
  ).length;
  const totalCount = order.fulfilmentInstances.length;
  const progressPercent = Math.round(
    (deliveredCount / Math.max(1, totalCount)) * 100
  );
  const primaryBox = order.items.find((i) => i.type === "box");
  const primaryTitle =
    order.items[0]?.productNameSnapshot || "Curated Abuja Harvest Box";

  function handleReorder() {
    if (!primaryBox) return;
    setPlanType(order.planType);
    quickAddBox(primaryBox.productId);
  }

  return (
    <article className="rounded-2xl bg-white border border-farm-border p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-farm-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-farm-slate tabular-nums">
              Order #{order.orderRef}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-farm-mist text-farm-emerald text-xs font-semibold">
              {order.planType === "FOUR_WEEK_MONTHLY"
                ? "4-week plan"
                : "1-week order"}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-farm-cream border border-farm-border text-farm-forest text-xs font-medium">
              {deliveredCount} of {totalCount} delivered
            </span>
          </div>
          <h4 className="font-serif text-xl font-semibold text-farm-forest">
            {primaryTitle}
          </h4>
          <p className="text-xs text-farm-slate">
            {order.zoneName}, {order.slotLabel}
          </p>
        </div>

        <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2">
          <div className="text-left sm:text-right">
            <span className="text-xs text-farm-slate block">Total paid</span>
            <span className="font-serif text-2xl font-bold text-farm-forest tabular-nums">
              {formatKoboToNaira(order.totalPaidKobo)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {primaryBox && (
              <button
                type="button"
                onClick={handleReorder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-mist text-xs font-bold text-farm-forest hover:bg-farm-forest hover:text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reorder</span>
              </button>
            )}
            <Link
              href={`/order-confirmation/${encodeURIComponent(order.orderRef)}`}
              className="text-xs font-bold text-farm-emerald hover:underline"
            >
              View receipt
            </Link>
          </div>
        </div>
      </div>

      {/* Delivery Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-farm-slate">
          <span>Cycle progress</span>
          <span className="text-farm-forest font-semibold tabular-nums">
            {progressPercent}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-farm-cream overflow-hidden">
          <div
            style={{ width: `${progressPercent}%` }}
            className="h-full rounded-full bg-farm-emerald transition-all duration-500"
          />
        </div>
      </div>

      {/* Weekly Fulfilment Instances Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {order.fulfilmentInstances.map((inst) => (
          <div
            key={inst.id}
            className={`p-3.5 rounded-xl border space-y-1.5 ${
              inst.status === "PAUSED"
                ? "bg-farm-cream/40 border-farm-turmeric/50"
                : "bg-farm-cream/70 border-farm-border"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-farm-forest">
                Week {inst.weekNumber}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  STATUS_BADGE_MAP[inst.status] ||
                  "bg-farm-mist text-farm-emerald"
                }`}
              >
                {STATUS_LABEL_MAP[inst.status] || inst.status}
              </span>
            </div>
            <p className="font-serif text-base font-semibold text-farm-forest">
              {inst.scheduledDateLabel}
            </p>
            <p className="text-[11px] text-farm-slate">{inst.slotLabel}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
