"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  ChevronDown,
  Gift,
  MapPin,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { formatKoboToNaira } from "@/lib/format";

type PlanFilter = "ALL" | "FOUR_WEEK_MONTHLY" | "ONE_TIME_WEEKLY" | "GIFTS";

function formatOrderDateWAT(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Confirmed";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(date);
}

function formatOrderStatus(status: string): string {
  const normalized = status.toUpperCase();
  if (normalized === "PAID") return "Paid";
  if (normalized === "PENDING") return "Pending";
  if (normalized === "FAILED") return "Failed";
  if (normalized === "REFUNDED") return "Refunded";
  return status;
}

export default function DashboardOrdersPage() {
  const orders = useAuthStore((s) => s.orders);
  const quickAddBox = useCartStore((s) => s.quickAddBox);
  const setPlanType = useCartStore((s) => s.setPlanType);

  const [planFilter, setPlanFilter] = useState<PlanFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const totalSpentKobo = useMemo(
    () => orders.reduce((sum, ord) => sum + ord.totalPaidKobo, 0),
    [orders]
  );
  const totalSavingsKobo = useMemo(
    () => orders.reduce((sum, ord) => sum + ord.discountKobo, 0),
    [orders]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      if (planFilter === "FOUR_WEEK_MONTHLY" && ord.planType !== planFilter) {
        return false;
      }
      if (planFilter === "ONE_TIME_WEEKLY" && ord.planType !== planFilter) {
        return false;
      }
      if (planFilter === "GIFTS" && !ord.isGift) {
        return false;
      }
      if (!normalizedQuery) return true;

      const haystack = [
        ord.orderRef,
        ord.gatewayRef,
        ord.zoneName,
        ord.streetAddress,
        ...ord.items.map((i) => i.productNameSnapshot),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [orders, planFilter, normalizedQuery]);

  const monthlyCount = orders.filter(
    (o) => o.planType === "FOUR_WEEK_MONTHLY"
  ).length;
  const weeklyCount = orders.filter(
    (o) => o.planType === "ONE_TIME_WEEKLY"
  ).length;
  const giftCount = orders.filter((o) => o.isGift).length;

  return (
    <div className="space-y-6">
      {/* Quiet Inline Ledger Strip (Only rendered when orders exist) */}
      {orders.length > 0 && (
        <section className="rounded-2xl bg-white border border-farm-border divide-y sm:divide-y-0 sm:divide-x divide-farm-border grid grid-cols-1 sm:grid-cols-3">
          <div className="px-5 py-4">
            <span className="text-xs font-medium text-farm-slate block">
              Saved receipts
            </span>
            <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-0.5">
              {orders.length}
            </p>
          </div>
          <div className="px-5 py-4">
            <span className="text-xs font-medium text-farm-slate block">
              Total paid
            </span>
            <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-0.5">
              {formatKoboToNaira(totalSpentKobo)}
            </p>
          </div>
          <div className="px-5 py-4">
            <span className="text-xs font-medium text-farm-slate block">
              4-week plan savings
            </span>
            <p className="font-serif text-2xl font-bold text-farm-emerald tabular-nums mt-0.5">
              {formatKoboToNaira(totalSavingsKobo)}
            </p>
          </div>
        </section>
      )}

      {/* Search & Filter Toolbar */}
      {orders.length > 0 && (
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "ALL", label: "All orders", count: orders.length },
                {
                  id: "FOUR_WEEK_MONTHLY",
                  label: "4-week plans",
                  count: monthlyCount,
                },
                {
                  id: "ONE_TIME_WEEKLY",
                  label: "1-week orders",
                  count: weeklyCount,
                },
                { id: "GIFTS", label: "Gifts", count: giftCount },
              ] as { id: PlanFilter; label: string; count: number }[]
            ).map((tab) => {
              const active = planFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlanFilter(tab.id)}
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

          <div className="relative w-full md:w-72">
            <label htmlFor="orders-search" className="sr-only">
              Search orders by reference, box, or Abuja zone
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              id="orders-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference, box, or area..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-white border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear order search"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* Orders List or Clean Empty State */}
      {orders.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-10 sm:p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-farm-mist text-farm-emerald mx-auto flex items-center justify-center">
            <ReceiptText className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl font-semibold text-farm-forest">
              No orders yet
            </h2>
            <p className="text-sm text-farm-slate max-w-md mx-auto leading-relaxed">
              Your paid receipts, locked prices, and weekly Abuja delivery
              records will appear here as soon as you place an order.
            </p>
          </div>
          <Link
            href="/catalogue"
            className="inline-flex items-center px-6 py-3 rounded-xl bg-farm-cta text-white text-sm font-bold"
          >
            Browse curated boxes
          </Link>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-10 text-center space-y-3">
          <h2 className="font-serif text-xl font-semibold text-farm-forest">
            No matching orders
          </h2>
          <p className="text-sm text-farm-slate">
            Clear your search or switch back to All orders to see your history.
          </p>
          <button
            type="button"
            onClick={() => {
              setPlanFilter("ALL");
              setSearchQuery("");
            }}
            className="px-5 py-2.5 rounded-xl bg-farm-forest text-white text-xs font-bold"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const primaryBox = order.items.find((i) => i.type === "box");
            const deliveredCount = order.fulfilmentInstances.filter(
              (i) => i.status === "DELIVERED"
            ).length;
            const totalDrops = order.fulfilmentInstances.length;
            const isExpanded = expandedOrderId === order.id;

            return (
              <article
                key={order.id}
                className="rounded-2xl bg-white border border-farm-border overflow-hidden"
              >
                <div className="p-5 sm:p-6 space-y-4">
                  {/* Top Order Header */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-farm-border/80">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-farm-forest tabular-nums">
                          Order #{order.orderRef}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-farm-mist text-farm-emerald text-xs font-semibold">
                          {formatOrderStatus(order.status)}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-farm-cream border border-farm-border text-farm-forest text-xs font-medium">
                          {order.planType === "FOUR_WEEK_MONTHLY"
                            ? "4-week plan"
                            : "1-week order"}
                        </span>
                        {order.isGift && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-farm-turmeric/20 text-farm-deep text-xs font-semibold">
                            <Gift className="w-3 h-3" />
                            <span>Gift</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-farm-slate">
                        <span>{formatOrderDateWAT(order.createdAt)}</span>
                        <span>
                          Paid via{" "}
                          {order.gateway === "PAYSTACK"
                            ? "Paystack"
                            : "Flutterwave"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-farm-forest font-medium">
                          <MapPin className="w-3 h-3 text-farm-emerald" />
                          {order.zoneName}
                        </span>
                      </div>
                    </div>

                    {/* Right Price & Action Buttons */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-3 shrink-0">
                      <div className="text-left lg:text-right mr-1">
                        <span className="text-xs text-farm-slate block">
                          Total paid
                        </span>
                        <span className="font-serif text-2xl font-bold text-farm-forest tabular-nums">
                          {formatKoboToNaira(order.totalPaidKobo)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {primaryBox && (
                          <button
                            type="button"
                            onClick={() => {
                              setPlanType(order.planType);
                              quickAddBox(primaryBox.productId);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-mist text-xs font-bold text-farm-forest hover:bg-farm-forest hover:text-white transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reorder</span>
                          </button>
                        )}
                        <Link
                          href={`/order-confirmation/${encodeURIComponent(order.orderRef)}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-forest hover:bg-farm-emerald text-white text-xs font-bold transition-colors"
                        >
                          <ReceiptText className="w-3.5 h-3.5 text-farm-turmeric" />
                          <span>Receipt</span>
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Line Items Summary */}
                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-farm-charcoal">
                            {item.quantity}x {item.productNameSnapshot}
                          </span>
                          {item.addons && item.addons.length > 0 && (
                            <span className="text-xs text-farm-slate block">
                              + {item.addons.map((a) => a.name).join(", ")}
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-farm-forest tabular-nums shrink-0">
                          {formatKoboToNaira(
                            item.lockedUnitPriceKobo * item.quantity
                          )}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Bottom Meta + Expandable Details Toggle */}
                  <div className="pt-3 border-t border-farm-border/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-4 text-farm-slate">
                      <Link
                        href="/dashboard/deliveries"
                        className="inline-flex items-center gap-1.5 font-semibold text-farm-emerald hover:underline"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>
                          {deliveredCount} of {totalDrops} drops delivered
                        </span>
                      </Link>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-farm-emerald" />
                        <span>
                          {order.substitutionPreference === "CALL_APPROVE"
                            ? "Call to approve swaps"
                            : "Auto-refund missing items"}
                        </span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedOrderId(isExpanded ? null : order.id)
                      }
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 text-xs font-bold text-farm-forest hover:text-farm-emerald"
                    >
                      <span>{isExpanded ? "Hide details" : "Order details"}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {/* Expanded Delivery & Cost Breakdown */}
                  {isExpanded && (
                    <div className="p-4 rounded-xl bg-farm-cream border border-farm-border grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-farm-forest block">
                          Delivery destination
                        </span>
                        <p className="font-semibold text-farm-charcoal">
                          {order.isGift && order.recipientName
                            ? `${order.recipientName} (${order.recipientPhone})`
                            : `${order.buyerName} (${order.buyerPhone})`}
                        </p>
                        <p className="text-farm-charcoal">
                          {order.streetAddress}, {order.zoneName}
                        </p>
                        <p className="text-farm-slate">
                          Landmark: {order.landmark} ({order.slotLabel})
                        </p>
                        {order.gatePassNote && (
                          <p className="text-farm-slate">
                            Gate note: {order.gatePassNote}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-farm-forest block">
                          Price summary (Ref: {order.gatewayRef})
                        </span>
                        <div className="flex justify-between text-farm-slate">
                          <span>Basket subtotal</span>
                          <span className="font-semibold text-farm-charcoal tabular-nums">
                            {formatKoboToNaira(order.subtotalKobo)}
                          </span>
                        </div>
                        <div className="flex justify-between text-farm-slate">
                          <span>
                            Abuja delivery ({order.zoneName}, {totalDrops} drop
                            {totalDrops > 1 ? "s" : ""})
                          </span>
                          <span className="font-semibold text-farm-charcoal tabular-nums">
                            {formatKoboToNaira(order.deliveryFeeKobo)}
                          </span>
                        </div>
                        {order.discountKobo > 0 && (
                          <div className="flex justify-between text-farm-emerald font-semibold">
                            <span>Monthly savings (8% off)</span>
                            <span className="tabular-nums">
                              -{formatKoboToNaira(order.discountKobo)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-farm-forest pt-1.5 border-t border-farm-border">
                          <span>Total paid</span>
                          <span className="tabular-nums">
                            {formatKoboToNaira(order.totalPaidKobo)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
