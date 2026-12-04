"use client";

import Link from "next/link";
import {
  ChevronRight,
  ClipboardList,
  Gift,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { FulfilmentStatus } from "@/lib/validators";
import { formatKoboToNaira } from "@/lib/format";
import { canRoleAccessRoute, useAdminStore } from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";

function formatFulfilmentLabel(status?: FulfilmentStatus): string {
  switch (status) {
    case "LOCKED_FOR_PROCUREMENT":
      return "Locked for harvest";
    case "PACKED":
      return "Packed";
    case "OUT_FOR_DELIVERY":
      return "Out for delivery";
    case "DELIVERED":
      return "Delivered";
    case "PAUSED":
      return "Paused";
    case "FAILED":
      return "Failed";
    default:
      return "Scheduled";
  }
}

export default function AdminOverviewPage() {
  const staff = useAdminStore((s) => s.staff);
  const opsOrders = useAdminStore((s) => s.opsOrders);
  const slots = useAdminStore((s) => s.slots);
  const refundLogs = useAdminStore((s) => s.refundLogs);
  const paymentExceptions = useAdminStore((s) => s.paymentExceptions);
  const paymentOverrides = useAdminStore((s) => s.paymentOverrides);
  const customerOrders = useAuthStore((s) => s.orders);

  const role = staff?.role || "SUPER_ADMIN";
  const isManager = role === "SUPER_ADMIN" || role === "OPS_MANAGER";
  const canPick = canRoleAccessRoute(role, "/admin/picking-packing");
  const canDispatch = canRoleAccessRoute(role, "/admin/dispatch");
  const canManageLogistics = canRoleAccessRoute(role, "/admin/logistics");

  const allOrders = [...customerOrders, ...opsOrders];
  const paidOrders = allOrders.filter((o) => {
    const overrideStatus = paymentOverrides[o.orderRef]?.status;
    if (overrideStatus) return overrideStatus === "CONFIRMED";
    return o.status === "PAID";
  });
  const confirmedExceptions = paymentExceptions.filter(
    (exc) => exc.status === "CONFIRMED"
  );
  const confirmedRefs = new Set([
    ...paidOrders.map((o) => o.orderRef),
    ...confirmedExceptions.map((e) => e.orderRef),
  ]);
  const grossConfirmedKobo =
    paidOrders.reduce((sum, ord) => sum + ord.totalPaidKobo, 0) +
    confirmedExceptions.reduce((sum, exc) => sum + exc.amountKobo, 0);
  const refundedOnConfirmedKobo = refundLogs
    .filter((r) => confirmedRefs.has(r.orderRef))
    .reduce((sum, r) => sum + r.amountKobo, 0);
  const netConfirmedRevenueKobo = Math.max(
    0,
    grossConfirmedKobo - refundedOnConfirmedKobo
  );

  const attentionRefs = new Set<string>();
  for (const ord of allOrders) {
    const eff =
      paymentOverrides[ord.orderRef]?.status ||
      (ord.status === "PAID"
        ? "CONFIRMED"
        : ord.status === "REFUNDED"
          ? "REFUNDED"
          : ord.status === "CANCELLED"
            ? "FAILED"
            : "PENDING_VERIFICATION");
    if (
      eff === "PENDING_VERIFICATION" ||
      eff === "DISPUTED" ||
      eff === "FAILED"
    ) {
      attentionRefs.add(ord.orderRef);
    }
  }
  for (const exc of paymentExceptions) {
    if (
      exc.status === "PENDING_VERIFICATION" ||
      exc.status === "DISPUTED" ||
      exc.status === "FAILED"
    ) {
      attentionRefs.add(exc.orderRef);
    }
  }
  const paymentAttentionCount = attentionRefs.size;

  const activeFourWeekCount = paidOrders.filter(
    (o) => o.planType === "FOUR_WEEK_MONTHLY"
  ).length;

  const currentCycleDrops = paidOrders.flatMap((ord) =>
    ord.fulfilmentInstances
      .filter((inst) => inst.weekNumber === 1)
      .map((inst) => ({ order: ord, instance: inst }))
  );

  const packedOrOutCount = currentCycleDrops.filter(
    ({ instance }) =>
      instance.status === "PACKED" ||
      instance.status === "OUT_FOR_DELIVERY" ||
      instance.status === "DELIVERED"
  ).length;

  const pendingPackCount = currentCycleDrops.filter(
    ({ instance }) =>
      instance.status === "SCHEDULED" ||
      instance.status === "LOCKED_FOR_PROCUREMENT"
  ).length;

  const readyToDispatchCount = currentCycleDrops.filter(
    ({ instance }) =>
      instance.status === "PACKED" || instance.status === "OUT_FOR_DELIVERY"
  ).length;

  const totalCapacity = slots.reduce((sum, s) => sum + s.maxCapacity, 0);
  const totalBooked = slots.reduce(
    (sum, s) => sum + (s.maxCapacity - s.slotsLeft),
    0
  );
  const utilizationPct =
    totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : 0;

  const callApproveCount = paidOrders.filter(
    (o) => o.substitutionPreference === "CALL_APPROVE"
  ).length;
  const autoRefundCount = paidOrders.filter(
    (o) => o.substitutionPreference === "AUTO_REFUND"
  ).length;
  const giftOrdersCount = paidOrders.filter((o) => o.isGift).length;

  const zoneCounts = currentCycleDrops.reduce<Record<string, number>>(
    (acc, { instance }) => {
      acc[instance.zoneName] = (acc[instance.zoneName] || 0) + 1;
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-6">
      {/* Focused Active Cycle Banner (RBAC-Filtered Quick Actions) */}
      <section className="rounded-2xl bg-farm-forest text-white border border-farm-deep/40 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-farm-turmeric">
            Active Abuja Harvest Cycle
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white leading-tight">
            {currentCycleDrops.length} deliveries scheduled across Abuja this
            week
          </h2>
          <p className="text-xs sm:text-sm text-farm-cream/80 max-w-xl leading-relaxed">
            Overall slot capacity is at{" "}
            <strong className="text-white">{utilizationPct}%</strong> (
            {totalBooked} of {totalCapacity} slots reserved). Procurement locks
            Thursday at 6:00 PM WAT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canPick && (
            <Link
              href="/admin/picking-packing"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-farm-cream text-farm-forest font-bold text-xs sm:text-sm hover:bg-white transition-colors"
            >
              <ClipboardList
                className="w-4 h-4 text-farm-emerald"
                aria-hidden="true"
              />
              <span>Picking List</span>
            </Link>
          )}
          {canDispatch && (
            <Link
              href="/admin/dispatch"
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors ${
                canPick
                  ? "bg-white/10 border border-white/20 text-white hover:bg-white/15"
                  : "bg-farm-cream text-farm-forest hover:bg-white"
              }`}
            >
              <Truck
                className={`w-4 h-4 ${canPick ? "text-farm-turmeric" : "text-farm-emerald"}`}
                aria-hidden="true"
              />
              <span>Dispatch Queue</span>
            </Link>
          )}
        </div>
      </section>

      {/* Single Hairline-Divided KPI Ledger (Financials Hidden for Packer/Dispatcher) */}
      <section className="rounded-2xl overflow-hidden border border-farm-border bg-farm-border gap-px grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bg-white p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Confirmed cycle orders
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1">
            {paidOrders.length}
          </p>
          <span className="text-xs text-farm-slate mt-0.5 block">
            {giftOrdersCount} gift box{giftOrdersCount === 1 ? "" : "es"}
          </span>
        </div>

        {isManager ? (
          <Link
            href="/admin/payments"
            className="bg-white p-5 hover:bg-farm-cream/55 transition-colors block group"
          >
            <span className="text-xs font-medium text-farm-slate flex items-center justify-between gap-2">
              <span>Confirmed inflow</span>
              <ChevronRight
                className="w-3.5 h-3.5 text-farm-emerald shrink-0"
                aria-hidden="true"
              />
            </span>
            <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1 group-hover:text-farm-emerald transition-colors">
              {formatKoboToNaira(netConfirmedRevenueKobo)}
            </p>
            <span
              className={`text-xs mt-0.5 block ${
                paymentAttentionCount > 0
                  ? "text-farm-terracotta font-semibold"
                  : "text-farm-slate"
              }`}
            >
              {paymentAttentionCount > 0
                ? `${paymentAttentionCount} payment item${paymentAttentionCount === 1 ? "" : "s"} need review`
                : refundedOnConfirmedKobo > 0
                  ? `${formatKoboToNaira(refundedOnConfirmedKobo)} refunded`
                  : "All payments reconciled"}
            </span>
          </Link>
        ) : role === "PACKER" ? (
          <div className="bg-white p-5">
            <span className="text-xs font-medium text-farm-slate block">
              Awaiting packing
            </span>
            <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1">
              {pendingPackCount}
            </p>
            <span className="text-xs text-farm-slate mt-0.5 block">
              Boxes still to pack
            </span>
          </div>
        ) : (
          <div className="bg-white p-5">
            <span className="text-xs font-medium text-farm-slate block">
              Active dispatch queue
            </span>
            <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1">
              {readyToDispatchCount}
            </p>
            <span className="text-xs text-farm-slate mt-0.5 block">
              Packed or out with riders
            </span>
          </div>
        )}

        <div className="bg-white p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Active 4-week plans
          </span>
          <p className="font-serif text-2xl font-bold text-farm-emerald tabular-nums mt-1">
            {activeFourWeekCount}
          </p>
          <span className="text-xs text-farm-slate mt-0.5 block">
            Recurring weekly households
          </span>
        </div>

        <div className="bg-white p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Cycle prep progress
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1">
            {packedOrOutCount} / {currentCycleDrops.length}
          </p>
          <span className="text-xs text-farm-slate mt-0.5 block">
            Packed, out, or delivered
          </span>
        </div>
      </section>

      {/* Main 2-Column Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Abuja Slot Capacity + Recent Orders */}
        <div className="lg:col-span-8 space-y-6">
          {/* Slot Utilization */}
          <section className="rounded-2xl bg-white border border-farm-border p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-farm-forest">
                Abuja Delivery Window Capacity
              </h2>
              {canManageLogistics && (
                <Link
                  href="/admin/logistics"
                  className="text-xs font-bold text-farm-emerald hover:underline"
                >
                  Adjust caps
                </Link>
              )}
            </div>

            <div className="space-y-3.5">
              {slots.map((slot) => {
                const booked = slot.maxCapacity - slot.slotsLeft;
                const pct = Math.min(
                  100,
                  Math.round((booked / Math.max(1, slot.maxCapacity)) * 100)
                );
                const isFull = slot.status === "full" || slot.slotsLeft === 0;
                return (
                  <div
                    key={slot.id}
                    className="p-4 rounded-xl bg-farm-cream/70 border border-farm-border space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-farm-forest">
                        {slot.dayLabel} ({slot.timeWindow})
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold tabular-nums ${
                          isFull
                            ? "bg-farm-terracottaTint text-farm-terracotta"
                            : "bg-farm-mist text-farm-emerald"
                        }`}
                      >
                        {isFull
                          ? "Full"
                          : `${slot.slotsLeft} of ${slot.maxCapacity} open`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white border border-farm-border overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all ${
                          isFull ? "bg-farm-terracotta" : "bg-farm-emerald"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Latest Orders List */}
          <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-farm-border flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-farm-forest">
                Active Cycle Orders
              </h2>
              <Link
                href="/admin/orders"
                className="text-xs font-bold text-farm-emerald hover:underline"
              >
                View all orders
              </Link>
            </div>

            <div className="divide-y divide-farm-border">
              {paidOrders.slice(0, 5).map((ord) => {
                const week1 = ord.fulfilmentInstances[0];
                return (
                  <Link
                    key={ord.id}
                    href={`/admin/orders?ref=${encodeURIComponent(ord.orderRef)}`}
                    className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-farm-cream/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-farm-forest tabular-nums">
                          #{ord.orderRef}
                        </span>
                        <span className="text-xs text-farm-slate truncate">
                          {ord.buyerName}
                        </span>
                        {ord.isGift && (
                          <span className="px-2 py-0.5 rounded-full bg-farm-turmeric/20 text-farm-deep text-[11px] font-semibold">
                            Gift
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-farm-slate truncate mt-0.5">
                        {ord.items[0]?.productNameSnapshot} ({ord.zoneName})
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        {isManager && (
                          <span className="text-sm font-bold text-farm-forest tabular-nums block">
                            {formatKoboToNaira(ord.totalPaidKobo)}
                          </span>
                        )}
                        <span className="text-xs text-farm-emerald font-semibold">
                          {formatFulfilmentLabel(week1?.status)}
                        </span>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 text-farm-slate"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Zone Breakdown + Substitution & Gift Watchlist */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="rounded-2xl bg-white border border-farm-border p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-semibold text-farm-forest flex items-center gap-2">
                <MapPin
                  className="w-4 h-4 text-farm-emerald"
                  aria-hidden="true"
                />
                <span>Drops by Abuja Zone</span>
              </h2>
              {canDispatch && (
                <Link
                  href="/admin/dispatch"
                  className="text-xs font-bold text-farm-emerald hover:underline"
                >
                  Assign
                </Link>
              )}
            </div>

            <div className="space-y-2.5 text-xs">
              {Object.entries(zoneCounts).map(([zone, count]) => (
                <div
                  key={zone}
                  className="px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border flex items-center justify-between"
                >
                  <span className="font-semibold text-farm-forest">{zone}</span>
                  <span className="font-bold text-farm-emerald tabular-nums">
                    {count} drop{count === 1 ? "" : "s"}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-farm-border p-5 space-y-3.5">
            <h2 className="font-serif text-lg font-semibold text-farm-forest flex items-center gap-2">
              <ShieldCheck
                className="w-4 h-4 text-farm-emerald"
                aria-hidden="true"
              />
              <span>Packing Slip Alerts</span>
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-farm-mist/70 border border-farm-sage/25 flex items-center justify-between">
                <span className="font-medium text-farm-forest">
                  Call to approve swaps
                </span>
                <span className="font-bold text-farm-emerald tabular-nums">
                  {callApproveCount}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-farm-cream border border-farm-border flex items-center justify-between">
                <span className="font-medium text-farm-forest">
                  Auto-refund missing items
                </span>
                <span className="font-bold text-farm-forest tabular-nums">
                  {autoRefundCount}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-farm-turmeric/15 border border-farm-turmeric/35 flex items-center justify-between">
                <span className="font-medium text-farm-forest inline-flex items-center gap-1.5">
                  <Gift
                    className="w-3.5 h-3.5 text-farm-deep"
                    aria-hidden="true"
                  />
                  <span>Orders with gift notes</span>
                </span>
                <span className="font-bold text-farm-deep tabular-nums">
                  {giftOrdersCount}
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
