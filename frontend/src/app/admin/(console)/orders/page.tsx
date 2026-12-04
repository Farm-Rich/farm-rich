"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  ChevronRight,
  ClipboardList,
  Copy,
  Gift,
  KeyRound,
  MapPin,
  Pencil,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { CustomerOrder } from "@/lib/catalogData";
import type { FulfilmentStatus } from "@/lib/validators";
import {
  formatKoboToNaira,
  formatNairaInput,
  parseNairaInputToKobo,
} from "@/lib/format";
import { useModalLock } from "@/lib/useModalLock";
import { canRoleAccessRoute, useAdminStore } from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

type QuickTab =
  | "ALL"
  | "NEEDS_PREP"
  | "PACKED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "GIFTS";

const FULFILMENT_STATUS_OPTIONS: { value: FulfilmentStatus; label: string }[] = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "LOCKED_FOR_PROCUREMENT", label: "Locked for harvest" },
  { value: "PACKED", label: "Packed" },
  { value: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "PAUSED", label: "Paused" },
  { value: "FAILED", label: "Failed delivery" },
];

function formatStatusBadge(status: FulfilmentStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case "DELIVERED":
      return { label: "Delivered", classes: "bg-farm-forest text-white" };
    case "OUT_FOR_DELIVERY":
      return {
        label: "Out for delivery",
        classes: "bg-farm-turmeric text-farm-deep",
      };
    case "PACKED":
      return { label: "Packed", classes: "bg-farm-emerald text-white" };
    case "LOCKED_FOR_PROCUREMENT":
      return {
        label: "Locked for harvest",
        classes: "bg-farm-terracottaTint text-farm-terracotta",
      };
    case "PAUSED":
      return { label: "Paused", classes: "bg-farm-turmeric/25 text-farm-deep" };
    case "FAILED":
      return { label: "Failed", classes: "bg-farm-terracotta text-white" };
    default:
      return {
        label: "Scheduled",
        classes: "bg-farm-mist text-farm-emerald",
      };
  }
}

function formatOrderTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Confirmed";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(d);
}

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const deepLinkRef = searchParams.get("ref");

  const staff = useAdminStore((s) => s.staff);
  const opsOrders = useAdminStore((s) => s.opsOrders);
  const zones = useAdminStore((s) => s.zones);
  const slots = useAdminStore((s) => s.slots);
  const refundLogs = useAdminStore((s) => s.refundLogs);
  const updateOpsStatus = useAdminStore((s) => s.updateFulfilmentStatus);
  const logPartialRefund = useAdminStore((s) => s.logPartialRefund);

  const role = staff?.role || "SUPER_ADMIN";
  const isManager = role === "SUPER_ADMIN" || role === "OPS_MANAGER";
  const canOpenPackingSlip = canRoleAccessRoute(role, "/admin/picking-packing");

  const customerOrders = useAuthStore((s) => s.orders);
  const updateCustomerStatus = useAuthStore(
    (s) => s.adminUpdateFulfilmentStatus
  );
  const showToast = useCartStore((s) => s.showToast);

  const [quickTab, setQuickTab] = useState<QuickTab>("ALL");
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState("ALL");
  const [slotFilter, setSlotFilter] = useState("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [editingInstId, setEditingInstId] = useState<string | null>(null);
  const [pendingInstStatus, setPendingInstStatus] =
    useState<FulfilmentStatus>("SCHEDULED");

  const [refundFormOpen, setRefundFormOpen] = useState(false);
  const [refundNaira, setRefundNaira] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState<string | null>(null);

  const drawerRef = useRef<HTMLDivElement>(null);

  const allOrders = useMemo<CustomerOrder[]>(
    () => [...customerOrders, ...opsOrders],
    [customerOrders, opsOrders]
  );

  // Open specific order automatically when linked via ?ref=FR-2026-...
  useEffect(() => {
    if (!deepLinkRef) return;
    const match = allOrders.find(
      (o) => o.orderRef.toLowerCase() === deepLinkRef.toLowerCase()
    );
    if (match) setSelectedOrderId(match.id);
  }, [deepLinkRef, allOrders]);

  const selectedOrder =
    allOrders.find((o) => o.id === selectedOrderId) || null;

  useModalLock({
    isOpen: Boolean(selectedOrder),
    onClose: () => setSelectedOrderId(null),
    containerRef: drawerRef,
  });

  // Live tab counts
  const tabCounts = useMemo(() => {
    let needsPrep = 0;
    let packed = 0;
    let outForDelivery = 0;
    let delivered = 0;
    let gifts = 0;

    for (const ord of allOrders) {
      const w1 = ord.fulfilmentInstances[0]?.status || "SCHEDULED";
      if (w1 === "SCHEDULED" || w1 === "LOCKED_FOR_PROCUREMENT") needsPrep += 1;
      if (w1 === "PACKED") packed += 1;
      if (w1 === "OUT_FOR_DELIVERY") outForDelivery += 1;
      if (w1 === "DELIVERED") delivered += 1;
      if (ord.isGift) gifts += 1;
    }

    return {
      ALL: allOrders.length,
      NEEDS_PREP: needsPrep,
      PACKED: packed,
      OUT_FOR_DELIVERY: outForDelivery,
      DELIVERED: delivered,
      GIFTS: gifts,
    };
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allOrders.filter((ord) => {
      const w1 = ord.fulfilmentInstances[0]?.status || "SCHEDULED";
      if (
        quickTab === "NEEDS_PREP" &&
        w1 !== "SCHEDULED" &&
        w1 !== "LOCKED_FOR_PROCUREMENT"
      ) {
        return false;
      }
      if (quickTab === "PACKED" && w1 !== "PACKED") return false;
      if (quickTab === "OUT_FOR_DELIVERY" && w1 !== "OUT_FOR_DELIVERY") {
        return false;
      }
      if (quickTab === "DELIVERED" && w1 !== "DELIVERED") return false;
      if (quickTab === "GIFTS" && !ord.isGift) return false;

      if (zoneFilter !== "ALL" && ord.zoneId !== zoneFilter) return false;
      if (slotFilter !== "ALL" && ord.slotId !== slotFilter) return false;

      if (!q) return true;
      const hay = [
        ord.orderRef,
        ord.gatewayRef,
        ord.buyerName,
        ord.buyerEmail,
        ord.recipientName || "",
        ord.zoneName,
        ord.streetAddress,
        ...ord.items.map((i) => i.productNameSnapshot),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allOrders, quickTab, search, zoneFilter, slotFilter]);

  function openOrderDrawer(orderId: string) {
    setSelectedOrderId(orderId);
    setRefundFormOpen(false);
    setRefundError(null);
    setCopiedRef(false);
  }

  function handleUpdateStatus(
    order: CustomerOrder,
    instanceId: string,
    nextStatus: FulfilmentStatus,
    weekNumber: number
  ) {
    const isOps = opsOrders.some((o) => o.id === order.id);
    if (isOps) {
      updateOpsStatus(order.id, instanceId, nextStatus);
    } else {
      updateCustomerStatus(order.id, instanceId, nextStatus);
    }
    showToast(
      `Order #${order.orderRef} Week ${weekNumber} updated to ${formatStatusBadge(nextStatus).label}.`
    );
  }

  function handleCopyRef(ref: string) {
    navigator.clipboard?.writeText(ref).catch(() => {});
    setCopiedRef(true);
    showToast(`Copied #${ref}.`);
    setTimeout(() => setCopiedRef(false), 1800);
  }

  function handleLogRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrder) return;
    const amountKobo = parseNairaInputToKobo(refundNaira);
    if (amountKobo <= 0) {
      setRefundError("Enter a valid Naira amount greater than 0.");
      document.getElementById("refund-amount-ngn")?.focus();
      return;
    }
    if (amountKobo > selectedOrder.totalPaidKobo) {
      setRefundError("Refund cannot exceed total amount paid for this order.");
      document.getElementById("refund-amount-ngn")?.focus();
      return;
    }
    if (refundReason.trim().length < 4) {
      setRefundError("Enter a short reason (e.g. Unavailable seasonal okro).");
      document.getElementById("refund-reason")?.focus();
      return;
    }

    setRefundError(null);
    logPartialRefund({
      orderId: selectedOrder.id,
      orderRef: selectedOrder.orderRef,
      amountKobo,
      reason: refundReason,
    });
    setRefundNaira("");
    setRefundReason("");
    setRefundFormOpen(false);
    showToast(
      `Logged ${formatKoboToNaira(amountKobo)} partial refund for #${selectedOrder.orderRef}.`
    );
  }

  const hasActiveFilters =
    quickTab !== "ALL" ||
    search.trim().length > 0 ||
    zoneFilter !== "ALL" ||
    slotFilter !== "ALL";

  const selectedRefunds = selectedOrder
    ? refundLogs.filter((r) => r.orderId === selectedOrder.id)
    : [];

  return (
    <div className="space-y-5">
      {/* Quick Status Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            { id: "ALL", label: "All orders", count: tabCounts.ALL },
            { id: "NEEDS_PREP", label: "Needs prep", count: tabCounts.NEEDS_PREP },
            { id: "PACKED", label: "Packed", count: tabCounts.PACKED },
            {
              id: "OUT_FOR_DELIVERY",
              label: "Out for delivery",
              count: tabCounts.OUT_FOR_DELIVERY,
            },
            { id: "DELIVERED", label: "Delivered", count: tabCounts.DELIVERED },
            { id: "GIFTS", label: "Gifts", count: tabCounts.GIFTS },
          ] as { id: QuickTab; label: string; count: number }[]
        ).map((tab) => {
          const active = quickTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setQuickTab(tab.id)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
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

      {/* Compact Search & Abuja Zone / Window Filter Bar */}
      <section className="rounded-2xl bg-white border border-farm-border p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="relative sm:col-span-2 lg:col-span-6">
          <label htmlFor="admin-order-search" className="sr-only">
            Search orders by reference, customer, recipient, or box
          </label>
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            id="admin-order-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search #ref, buyer, recipient, or box..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="admin-zone-filter" className="sr-only">
            Filter by Abuja zone
          </label>
          <select
            id="admin-zone-filter"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
          >
            <option value="ALL">All Abuja zones</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="admin-slot-filter" className="sr-only">
            Filter by delivery window
          </label>
          <select
            id="admin-slot-filter"
            value={slotFilter}
            onChange={(e) => setSlotFilter(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
          >
            <option value="ALL">All delivery windows</option>
            {slots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.dayLabel} ({s.timeWindow})
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Orders List Container */}
      <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
        <div className="px-5 py-3 border-b border-farm-border flex items-center justify-between gap-2 text-xs text-farm-slate">
          <span>
            Showing{" "}
            <strong className="text-farm-forest">{filteredOrders.length}</strong>{" "}
            of {allOrders.length} order{allOrders.length === 1 ? "" : "s"}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQuickTab("ALL");
                setSearch("");
                setZoneFilter("ALL");
                setSlotFilter("ALL");
              }}
              className="font-bold text-farm-emerald hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="font-serif text-xl font-semibold text-farm-forest">
              No matching orders
            </p>
            <p className="text-sm text-farm-slate">
              Clear your search or switch back to All orders to view the active
              Abuja cycle.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuickTab("ALL");
                  setSearch("");
                  setZoneFilter("ALL");
                  setSlotFilter("ALL");
                }}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold"
              >
                Show all orders
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Clean 5-Column Ledger (No Cramped Horizontal Scroll) */}
            <div className="hidden md:block">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-farm-cream/70 border-b border-farm-border text-xs text-farm-slate">
                    <th className="py-3 px-5 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Customer &amp; Box</th>
                    <th className="py-3 px-4 font-semibold">Abuja Zone</th>
                    <th className="py-3 px-4 font-semibold">Status &amp; Rule</th>
                    <th className="py-3 px-5 font-semibold text-right">
                      {isManager ? "Total Paid" : "Drops"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-farm-border">
                  {filteredOrders.map((ord) => {
                    const w1 = ord.fulfilmentInstances[0];
                    const badge = formatStatusBadge(w1?.status || "SCHEDULED");
                    const isSelected = selectedOrderId === ord.id;
                    return (
                      <tr
                        key={ord.id}
                        onClick={() => openOrderDrawer(ord.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-farm-mist/60"
                            : "hover:bg-farm-cream/55"
                        }`}
                      >
                        <td className="py-4 px-5 align-top whitespace-nowrap">
                          <span className="font-bold text-farm-forest tabular-nums block">
                            #{ord.orderRef}
                          </span>
                          <span className="text-xs text-farm-slate block mt-0.5">
                            {ord.planType === "FOUR_WEEK_MONTHLY"
                              ? "4-week plan"
                              : "1-week order"}
                          </span>
                        </td>

                        <td className="py-4 px-4 align-top max-w-[260px]">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-farm-charcoal truncate">
                              {ord.buyerName}
                            </span>
                            {ord.isGift && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-farm-turmeric/20 text-farm-deep text-[11px] font-semibold shrink-0">
                                <Gift className="w-3 h-3" aria-hidden="true" />
                                <span>Gift</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-farm-slate truncate mt-0.5">
                            {ord.items[0]?.productNameSnapshot}
                            {ord.items.length > 1
                              ? ` + ${ord.items.length - 1} more`
                              : ""}
                          </p>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <span className="font-medium text-farm-forest block">
                            {ord.zoneName}
                          </span>
                          <span className="text-xs text-farm-slate block mt-0.5">
                            {w1?.scheduledDateLabel || "Upcoming"}
                          </span>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[11px] text-farm-slate block mt-1">
                            {ord.substitutionPreference === "CALL_APPROVE"
                              ? "Call to approve swap"
                              : "Auto-refund missing"}
                          </span>
                        </td>

                        <td className="py-4 px-5 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <div>
                              {isManager ? (
                                <>
                                  <span className="font-serif text-base font-bold text-farm-forest tabular-nums block">
                                    {formatKoboToNaira(ord.totalPaidKobo)}
                                  </span>
                                  <span className="text-[11px] text-farm-slate">
                                    {ord.gateway === "PAYSTACK"
                                      ? "Paystack"
                                      : "Flutterwave"}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="text-xs font-bold text-farm-forest tabular-nums block">
                                    {ord.items.length} item
                                    {ord.items.length === 1 ? "" : "s"}
                                  </span>
                                  <span className="text-[11px] text-farm-slate">
                                    {ord.fulfilmentInstances.length} week
                                    {ord.fulfilmentInstances.length === 1
                                      ? ""
                                      : "s"}
                                  </span>
                                </>
                              )}
                            </div>
                            <button
                              type="button"
                              aria-label={`Inspect order ${ord.orderRef}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                openOrderDrawer(ord.id);
                              }}
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-farm-slate hover:bg-farm-mist hover:text-farm-forest transition-colors"
                            >
                              <ChevronRight
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Order Cards (Zero Horizontal Scroll) */}
            <div className="md:hidden divide-y divide-farm-border">
              {filteredOrders.map((ord) => {
                const w1 = ord.fulfilmentInstances[0];
                const badge = formatStatusBadge(w1?.status || "SCHEDULED");
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => openOrderDrawer(ord.id)}
                    className="w-full p-4 text-left hover:bg-farm-cream/60 transition-colors space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-farm-forest tabular-nums">
                            #{ord.orderRef}
                          </span>
                          {ord.isGift && (
                            <span className="px-2 py-0.5 rounded-full bg-farm-turmeric/20 text-farm-deep text-[11px] font-semibold">
                              Gift
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-farm-charcoal mt-0.5">
                          {ord.buyerName}
                        </p>
                      </div>
                      {isManager && (
                        <span className="font-serif text-base font-bold text-farm-forest tabular-nums shrink-0">
                          {formatKoboToNaira(ord.totalPaidKobo)}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-farm-slate truncate">
                      {ord.items[0]?.productNameSnapshot}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-farm-forest font-medium">
                        {ord.zoneName} ({w1?.scheduledDateLabel || "Upcoming"})
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Focus-Trapped Slide-Over Order Detail Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-farm-deep/70"
          role="dialog"
          aria-modal="true"
          aria-label={`Order details for ${selectedOrder.orderRef}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrderId(null);
          }}
        >
          <div
            ref={drawerRef}
            tabIndex={-1}
            className="bg-farm-cream w-full max-w-xl h-dvh shadow-2xl border-l border-farm-border flex flex-col focus:outline-none"
          >
            {/* Drawer Header */}
            <div className="px-6 py-4 bg-white border-b border-farm-border flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-xl font-semibold text-farm-forest tabular-nums">
                    Order #{selectedOrder.orderRef}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(selectedOrder.orderRef)}
                    aria-label="Copy order reference"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-farm-slate hover:text-farm-forest hover:bg-farm-cream transition-colors"
                  >
                    {copiedRef ? (
                      <Check
                        className="w-3.5 h-3.5 text-farm-emerald"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-farm-slate truncate">
                  {formatOrderTimestamp(selectedOrder.createdAt)}
                  {isManager
                    ? ` via ${
                        selectedOrder.gateway === "PAYSTACK"
                          ? "Paystack"
                          : "Flutterwave"
                      } (${selectedOrder.gatewayRef})`
                    : ` (${selectedOrder.zoneName})`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Close order details"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-farm-cream border border-farm-border text-farm-slate hover:text-farm-forest shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Substitution Consent Callout */}
              <div
                className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
                  selectedOrder.substitutionPreference === "CALL_APPROVE"
                    ? "bg-farm-mist border-farm-emerald/35 text-farm-forest"
                    : "bg-farm-terracottaTint border-farm-terracotta/30 text-farm-terracotta"
                }`}
              >
                <span className="inline-flex items-center gap-2 font-bold">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {selectedOrder.substitutionPreference === "CALL_APPROVE"
                      ? "Substitution Rule: Call Customer Before Swapping"
                      : "Substitution Rule: Auto-Refund Unavailable Item"}
                  </span>
                </span>
              </div>

              {/* Delivery & Recipient Snapshot */}
              <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm text-farm-forest">
                      {selectedOrder.isGift && selectedOrder.recipientName
                        ? selectedOrder.recipientName
                        : selectedOrder.buyerName}
                    </p>
                    <p className="text-farm-slate mt-0.5">
                      {selectedOrder.isGift && selectedOrder.recipientPhone
                        ? selectedOrder.recipientPhone
                        : selectedOrder.buyerPhone}
                    </p>
                    {selectedOrder.isGift ? (
                      <p className="text-farm-emerald font-semibold mt-1">
                        Gift ordered by {selectedOrder.buyerName} (
                        {selectedOrder.buyerEmail})
                      </p>
                    ) : (
                      <p className="text-farm-slate mt-0.5">
                        {selectedOrder.buyerEmail}
                      </p>
                    )}
                  </div>
                  {canOpenPackingSlip && (
                    <Link
                      href="/admin/picking-packing"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest shrink-0"
                    >
                      <ClipboardList
                        className="w-3.5 h-3.5 text-farm-emerald"
                        aria-hidden="true"
                      />
                      <span>Packing Slip</span>
                    </Link>
                  )}
                </div>

                <div className="pt-2.5 border-t border-farm-border space-y-1.5 text-farm-charcoal">
                  <p className="flex items-start gap-2">
                    <MapPin
                      className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>{selectedOrder.zoneName}:</strong>{" "}
                      {selectedOrder.streetAddress} (Landmark:{" "}
                      {selectedOrder.landmark})
                    </span>
                  </p>
                  {selectedOrder.gatePassNote && (
                    <p className="flex items-start gap-2">
                      <KeyRound
                        className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>Gate pass:</strong> {selectedOrder.gatePassNote}
                      </span>
                    </p>
                  )}
                  {selectedOrder.produceHandlingNote && (
                    <p className="text-farm-slate">
                      <strong className="text-farm-forest">Handling:</strong>{" "}
                      {selectedOrder.produceHandlingNote}
                    </p>
                  )}
                  {selectedOrder.giftNote && (
                    <div className="p-3 rounded-xl bg-farm-turmeric/15 border border-farm-turmeric/35 text-farm-forest">
                      <strong>Gift note:</strong> &ldquo;
                      {selectedOrder.giftNote}&rdquo;
                    </div>
                  )}
                </div>
              </div>

              {/* Weekly Fulfilment Status Controls */}
              <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3">
                <p className="text-xs font-bold text-farm-forest">
                  Weekly Fulfilment Schedule (
                  {selectedOrder.fulfilmentInstances.length} drop
                  {selectedOrder.fulfilmentInstances.length === 1 ? "" : "s"})
                </p>
                <div className="space-y-2.5">
                  {selectedOrder.fulfilmentInstances.map((inst) => {
                    const instBadge = formatStatusBadge(inst.status);
                    const isEditing = editingInstId === inst.id;
                    return (
                      <div
                        key={inst.id}
                        className="p-3 rounded-xl bg-farm-cream border border-farm-border space-y-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-farm-forest">
                              Week {inst.weekNumber}: {inst.scheduledDateLabel}
                            </p>
                            <p className="text-farm-slate">
                              {inst.slotLabel}
                              {inst.riderName
                                ? `, Rider: ${inst.riderName}`
                                : ""}
                            </p>
                          </div>

                          {!isEditing && (
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${instBadge.classes}`}
                              >
                                {instBadge.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingInstId(inst.id);
                                  setPendingInstStatus(inst.status);
                                }}
                                aria-label={`Edit Week ${inst.weekNumber} status`}
                                className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors cursor-pointer"
                              >
                                <Pencil
                                  className="w-3 h-3 text-farm-emerald"
                                  aria-hidden="true"
                                />
                                <span>Edit</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditing && (
                          <div className="pt-2 border-t border-farm-border flex flex-wrap items-center gap-2">
                            <label
                              htmlFor={`order-inst-status-${inst.id}`}
                              className="sr-only"
                            >
                              Select new status for Week {inst.weekNumber}
                            </label>
                            <select
                              id={`order-inst-status-${inst.id}`}
                              value={pendingInstStatus}
                              onChange={(e) =>
                                setPendingInstStatus(
                                  e.target.value as FulfilmentStatus
                                )
                              }
                              className="flex-1 min-w-[160px] min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald cursor-pointer"
                            >
                              {FULFILMENT_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={pendingInstStatus === inst.status}
                              onClick={() => {
                                handleUpdateStatus(
                                  selectedOrder,
                                  inst.id,
                                  pendingInstStatus,
                                  inst.weekNumber
                                );
                                setEditingInstId(null);
                              }}
                              className={`min-h-[40px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                                pendingInstStatus === "FAILED"
                                  ? "bg-farm-terracotta text-white"
                                  : "bg-farm-forest text-white hover:bg-farm-emerald"
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Confirm</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingInstId(null)}
                              className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-farm-slate hover:text-farm-forest cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Locked Items & Price Breakdown */}
              <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3 text-xs">
                <p className="font-bold text-farm-forest flex items-center gap-1.5">
                  <ReceiptText
                    className="w-4 h-4 text-farm-emerald"
                    aria-hidden="true"
                  />
                  <span>
                    {isManager
                      ? "Locked Items & Payment Summary"
                      : "Order Items"}
                  </span>
                </p>

                <div className="space-y-2">
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-farm-charcoal">
                          {item.quantity}x {item.productNameSnapshot}
                        </p>
                        {item.addons && item.addons.length > 0 && (
                          <p className="text-farm-slate">
                            + {item.addons.map((a) => a.name).join(", ")}
                          </p>
                        )}
                      </div>
                      {isManager && (
                        <span className="font-bold text-farm-forest tabular-nums shrink-0">
                          {formatKoboToNaira(
                            item.lockedUnitPriceKobo * item.quantity
                          )}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {isManager && (
                  <div className="pt-2.5 border-t border-farm-border space-y-1.5 text-farm-slate">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="tabular-nums font-medium text-farm-charcoal">
                        {formatKoboToNaira(selectedOrder.subtotalKobo)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Abuja delivery ({selectedOrder.zoneName})</span>
                      <span className="tabular-nums font-medium text-farm-charcoal">
                        {formatKoboToNaira(selectedOrder.deliveryFeeKobo)}
                      </span>
                    </div>
                    {selectedOrder.discountKobo > 0 && (
                      <div className="flex justify-between text-farm-emerald font-semibold">
                        <span>4-week plan discount (8% off)</span>
                        <span className="tabular-nums">
                          -{formatKoboToNaira(selectedOrder.discountKobo)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-sm text-farm-forest pt-2 border-t border-farm-border">
                      <span>Total Paid</span>
                      <span className="tabular-nums">
                        {formatKoboToNaira(selectedOrder.totalPaidKobo)}
                      </span>
                    </div>
                    <div className="pt-1 flex justify-end">
                      <Link
                        href={`/admin/payments?ref=${encodeURIComponent(selectedOrder.orderRef)}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-farm-emerald hover:underline"
                      >
                        <span>Inspect in Payments</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Progressive-Disclosure Partial Refund Section (Super Admin & Ops Manager Only) */}
              {isManager && (
                <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-farm-forest flex items-center gap-1.5">
                    <RotateCcw
                      className="w-3.5 h-3.5 text-farm-terracotta"
                      aria-hidden="true"
                    />
                    <span>Partial Refunds ({selectedRefunds.length})</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRefundFormOpen((prev) => !prev);
                      setRefundError(null);
                    }}
                    className="text-xs font-bold text-farm-terracotta hover:underline"
                  >
                    {refundFormOpen ? "Cancel" : "+ Log partial refund"}
                  </button>
                </div>

                {refundFormOpen && (
                  <form
                    onSubmit={handleLogRefund}
                    noValidate
                    className="space-y-3 pt-2 border-t border-farm-border"
                  >
                    {refundError && (
                      <p
                        id="refund-form-err"
                        role="alert"
                        className="text-xs font-semibold text-farm-terracotta"
                      >
                        {refundError}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="refund-amount-ngn"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Amount (NGN) *
                        </label>
                        <div className="flex min-h-[44px] rounded-xl bg-farm-cream border border-farm-border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25">
                          <span className="px-3 py-2 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center shrink-0">
                            ₦
                          </span>
                          <input
                            id="refund-amount-ngn"
                            type="text"
                            inputMode="numeric"
                            value={refundNaira}
                            aria-invalid={Boolean(refundError)}
                            aria-describedby={
                              refundError ? "refund-form-err" : undefined
                            }
                            onChange={(e) => {
                              setRefundNaira(formatNairaInput(e.target.value));
                              if (refundError) setRefundError(null);
                            }}
                            placeholder="2,500"
                            className="w-full px-3 py-2 bg-transparent text-base sm:text-xs font-bold text-farm-charcoal tabular-nums focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="refund-reason"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Reason *
                        </label>
                        <input
                          id="refund-reason"
                          type="text"
                          value={refundReason}
                          aria-invalid={Boolean(refundError)}
                          aria-describedby={
                            refundError ? "refund-form-err" : undefined
                          }
                          onChange={(e) => {
                            setRefundReason(e.target.value);
                            if (refundError) setRefundError(null);
                          }}
                          placeholder="e.g. Fresh okro failed QA"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs text-farm-charcoal focus:border-farm-emerald"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                    >
                      Record Partial Refund
                    </button>
                  </form>
                )}

                {selectedRefunds.length > 0 && (
                  <div className="space-y-1.5">
                    {selectedRefunds.map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded-xl bg-farm-terracottaTint text-xs flex items-center justify-between gap-2"
                      >
                        <span className="text-farm-forest">
                          <strong>{formatKoboToNaira(log.amountKobo)}</strong> (
                          {log.reason})
                        </span>
                        <span className="text-[11px] text-farm-slate">
                          by {log.loggedBy}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 rounded-2xl bg-white border border-farm-border animate-pulse" />
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
