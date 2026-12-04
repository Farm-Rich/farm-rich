"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Trash2,
  Truck,
  Users,
  X,
} from "lucide-react";
import type { FulfilmentStatus } from "@/lib/validators";
import { normalizeNigerianPhone } from "@/lib/format";
import { useAdminStore, type AbujaRider } from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { RiderAssignModal } from "@/components/admin/RiderAssignModal";
import { Modal } from "@/components/ui/Modal";

type DispatchFilterTab =
  | "ALL"
  | "UNASSIGNED"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "FAILED";

interface DispatchDrop {
  orderId: string;
  orderRef: string;
  isCustomerOrder: boolean;
  recipientName: string;
  recipientPhone: string;
  zoneName: string;
  streetAddress: string;
  landmark: string;
  gatePassNote?: string;
  instanceId: string;
  slotLabel: string;
  scheduledDateLabel: string;
  status: FulfilmentStatus;
  riderName?: string;
}

interface DispatchTarget {
  mode: "ZONE" | "INSTANCE";
  zoneName?: string;
  orderId?: string;
  orderRef?: string;
  instanceId?: string;
  currentRider?: string;
  isCustomerOrder?: boolean;
}

const DISPATCH_STATUS_OPTIONS: { value: FulfilmentStatus; label: string }[] = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "LOCKED_FOR_PROCUREMENT", label: "Locked for harvest" },
  { value: "PACKED", label: "Packed" },
  { value: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "FAILED", label: "Failed delivery" },
];

function formatDispatchStatus(status: FulfilmentStatus): string {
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
      return "Failed delivery";
    default:
      return "Scheduled";
  }
}

export default function AdminDispatchPage() {
  const opsOrders = useAdminStore((s) => s.opsOrders);
  const zones = useAdminStore((s) => s.zones);
  const riders = useAdminStore((s) => s.riders);
  const updateOpsStatus = useAdminStore((s) => s.updateFulfilmentStatus);
  const assignOpsRiderToInstance = useAdminStore(
    (s) => s.assignRiderToInstance
  );
  const assignOpsRiderToZoneBatch = useAdminStore(
    (s) => s.assignRiderToZoneBatch
  );
  const dispatchOpsZoneBatchOut = useAdminStore((s) => s.dispatchZoneBatchOut);
  const addRider = useAdminStore((s) => s.addRider);
  const updateRider = useAdminStore((s) => s.updateRider);
  const removeRider = useAdminStore((s) => s.removeRider);

  const customerOrders = useAuthStore((s) => s.orders);
  const updateCustomerStatus = useAuthStore(
    (s) => s.adminUpdateFulfilmentStatus
  );
  const assignCustomerRiderToInstance = useAuthStore(
    (s) => s.adminAssignRiderToInstance
  );
  const assignCustomerRiderToZoneBatch = useAuthStore(
    (s) => s.adminAssignRiderToZoneBatch
  );
  const dispatchCustomerZoneBatchOut = useAuthStore(
    (s) => s.adminDispatchZoneBatchOut
  );

  const showToast = useCartStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<DispatchFilterTab>("ALL");
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState("ALL");
  const [assignTarget, setAssignTarget] = useState<DispatchTarget | null>(null);
  const [editingStatusId, setEditingStatusId] = useState<string | null>(null);
  const [pendingStatus, setPendingStatus] =
    useState<FulfilmentStatus>("PACKED");
  const [confirmBatchZone, setConfirmBatchZone] = useState<string | null>(null);

  // Fleet / Riders Modal State
  const [fleetModalOpen, setFleetModalOpen] = useState(false);
  const [riderFormOpen, setRiderFormOpen] = useState(false);
  const [editingRiderId, setEditingRiderId] = useState<string | null>(null);
  const [confirmRemoveRiderId, setConfirmRemoveRiderId] = useState<
    string | null
  >(null);
  const [riderNameInput, setRiderNameInput] = useState("");
  const [riderPhoneInput, setRiderPhoneInput] = useState("");
  const [riderVehicleInput, setRiderVehicleInput] = useState("");
  const [riderZonesInput, setRiderZonesInput] = useState<string[]>([]);
  const [riderFormError, setRiderFormError] = useState<string | null>(null);

  // Merge live storefront orders + operational cycle orders
  const allDrops = useMemo<DispatchDrop[]>(() => {
    const opsIds = new Set(opsOrders.map((o) => o.id));
    const merged = [...customerOrders, ...opsOrders];
    const list: DispatchDrop[] = [];

    for (const ord of merged) {
      const w1 = ord.fulfilmentInstances[0];
      if (!w1 || w1.status === "PAUSED") continue;
      list.push({
        orderId: ord.id,
        orderRef: ord.orderRef,
        isCustomerOrder: !opsIds.has(ord.id),
        recipientName:
          ord.isGift && ord.recipientName ? ord.recipientName : ord.buyerName,
        recipientPhone:
          ord.isGift && ord.recipientPhone
            ? ord.recipientPhone
            : ord.buyerPhone,
        zoneName: w1.zoneName,
        streetAddress: w1.streetAddress,
        landmark: ord.landmark,
        gatePassNote: ord.gatePassNote,
        instanceId: w1.id,
        slotLabel: w1.slotLabel,
        scheduledDateLabel: w1.scheduledDateLabel,
        status: w1.status,
        riderName: w1.riderName,
      });
    }
    return list;
  }, [opsOrders, customerOrders]);

  // Live rider workload count (non-delivered assigned drops)
  const riderLoadMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const drop of allDrops) {
      if (drop.riderName && drop.status !== "DELIVERED") {
        map[drop.riderName] = (map[drop.riderName] || 0) + 1;
      }
    }
    return map;
  }, [allDrops]);

  const counts = useMemo(() => {
    let unassigned = 0;
    let ready = 0;
    let out = 0;
    let delivered = 0;
    let failed = 0;

    for (const d of allDrops) {
      if (!d.riderName && d.status !== "DELIVERED") unassigned += 1;
      if (
        d.status === "PACKED" ||
        d.status === "SCHEDULED" ||
        d.status === "LOCKED_FOR_PROCUREMENT"
      ) {
        ready += 1;
      }
      if (d.status === "OUT_FOR_DELIVERY") out += 1;
      if (d.status === "DELIVERED") delivered += 1;
      if (d.status === "FAILED") failed += 1;
    }

    return {
      ALL: allDrops.length,
      UNASSIGNED: unassigned,
      READY: ready,
      OUT_FOR_DELIVERY: out,
      DELIVERED: delivered,
      FAILED: failed,
    };
  }, [allDrops]);

  const filteredDrops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDrops.filter((d) => {
      if (
        activeTab === "UNASSIGNED" &&
        (Boolean(d.riderName) || d.status === "DELIVERED")
      ) {
        return false;
      }
      if (
        activeTab === "READY" &&
        d.status !== "PACKED" &&
        d.status !== "SCHEDULED" &&
        d.status !== "LOCKED_FOR_PROCUREMENT"
      ) {
        return false;
      }
      if (activeTab === "OUT_FOR_DELIVERY" && d.status !== "OUT_FOR_DELIVERY") {
        return false;
      }
      if (activeTab === "DELIVERED" && d.status !== "DELIVERED") return false;
      if (activeTab === "FAILED" && d.status !== "FAILED") return false;
      if (zoneFilter !== "ALL" && d.zoneName !== zoneFilter) return false;
      if (!q) return true;
      return [
        d.orderRef,
        d.recipientName,
        d.streetAddress,
        d.zoneName,
        d.riderName || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [allDrops, activeTab, zoneFilter, search]);

  const groupedByZone = useMemo(() => {
    const groups: Record<string, DispatchDrop[]> = {};
    for (const drop of filteredDrops) {
      if (!groups[drop.zoneName]) groups[drop.zoneName] = [];
      groups[drop.zoneName].push(drop);
    }
    return Object.entries(groups);
  }, [filteredDrops]);

  function handleUpdateStatus(drop: DispatchDrop, nextStatus: FulfilmentStatus) {
    if (drop.isCustomerOrder) {
      updateCustomerStatus(drop.orderId, drop.instanceId, nextStatus);
    } else {
      updateOpsStatus(drop.orderId, drop.instanceId, nextStatus);
    }
    showToast(
      `#${drop.orderRef} marked ${formatDispatchStatus(nextStatus)}.`
    );
  }

  function handleConfirmAssign(riderName: string) {
    if (!assignTarget) return;
    if (assignTarget.mode === "ZONE" && assignTarget.zoneName) {
      const opsCount = assignOpsRiderToZoneBatch(
        assignTarget.zoneName,
        riderName
      );
      const custCount = assignCustomerRiderToZoneBatch(
        assignTarget.zoneName,
        riderName
      );
      const total = opsCount + custCount;
      showToast(
        `Assigned ${riderName} to ${total} drop${total === 1 ? "" : "s"} in ${assignTarget.zoneName}.`
      );
      return;
    }
    if (
      assignTarget.mode === "INSTANCE" &&
      assignTarget.orderId &&
      assignTarget.instanceId
    ) {
      if (assignTarget.isCustomerOrder) {
        assignCustomerRiderToInstance(
          assignTarget.orderId,
          assignTarget.instanceId,
          riderName
        );
      } else {
        assignOpsRiderToInstance(
          assignTarget.orderId,
          assignTarget.instanceId,
          riderName
        );
      }
      showToast(`Assigned ${riderName} to #${assignTarget.orderRef}.`);
    }
  }

  function handleDispatchBatchOut(zoneName: string) {
    const opsCount = dispatchOpsZoneBatchOut(zoneName);
    const custCount = dispatchCustomerZoneBatchOut(zoneName);
    const total = opsCount + custCount;
    if (total === 0) {
      showToast(`Assign a rider to ready drops in ${zoneName} first.`);
      return;
    }
    showToast(
      `Dispatched ${total} drop${total === 1 ? "" : "s"} in ${zoneName} as Out for delivery.`
    );
  }

  function openAddRiderForm() {
    setEditingRiderId(null);
    setRiderNameInput("");
    setRiderPhoneInput("");
    setRiderVehicleInput("Insulated Van #05");
    setRiderZonesInput([]);
    setRiderFormError(null);
    setRiderFormOpen(true);
  }

  function openEditRiderForm(rider: AbujaRider) {
    setEditingRiderId(rider.id);
    setRiderNameInput(rider.name);
    setRiderPhoneInput(rider.phone.replace(/^\+234\s*/, ""));
    setRiderVehicleInput(rider.vehicle);
    setRiderZonesInput(rider.assignedZones);
    setRiderFormError(null);
    setRiderFormOpen(true);
  }

  function toggleRiderZone(name: string) {
    setRiderZonesInput((prev) =>
      prev.includes(name) ? prev.filter((z) => z !== name) : [...prev, name]
    );
  }

  function handleSaveRider(e: React.FormEvent) {
    e.preventDefault();
    if (riderNameInput.trim().length < 2) {
      setRiderFormError("Enter the rider's full name.");
      document.getElementById("rider-name-input")?.focus();
      return;
    }
    const cleanPhone = normalizeNigerianPhone(riderPhoneInput);
    if (cleanPhone.replace(/\D/g, "").length < 9) {
      setRiderFormError("Enter a valid Nigerian phone number.");
      document.getElementById("rider-phone-input")?.focus();
      return;
    }
    if (riderVehicleInput.trim().length < 2) {
      setRiderFormError("Enter the vehicle or dispatch bike label.");
      document.getElementById("rider-vehicle-input")?.focus();
      return;
    }

    setRiderFormError(null);
    const payload = {
      name: riderNameInput.trim(),
      phone: `+234 ${cleanPhone}`,
      vehicle: riderVehicleInput.trim(),
      assignedZones:
        riderZonesInput.length > 0 ? riderZonesInput : [zones[0]?.name || "Maitama"],
    };

    if (editingRiderId) {
      updateRider(editingRiderId, payload);
      showToast(`Updated rider ${payload.name}.`);
    } else {
      addRider(payload);
      showToast(`Added ${payload.name} to Abuja dispatch fleet.`);
    }
    setRiderFormOpen(false);
  }

  const hasActiveFilters =
    activeTab !== "ALL" || zoneFilter !== "ALL" || search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Compact Dispatch Progress Ledger + Fleet Management CTA */}
      <section className="rounded-2xl overflow-hidden border border-farm-border bg-farm-border gap-px grid grid-cols-2 lg:grid-cols-4">
        <div className="bg-white p-4 sm:p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Cycle drops
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-0.5">
            {counts.ALL}
          </p>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Unassigned
          </span>
          <p className="font-serif text-2xl font-bold text-farm-terracotta tabular-nums mt-0.5">
            {counts.UNASSIGNED}
          </p>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Out for delivery
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-0.5">
            {counts.OUT_FOR_DELIVERY}
          </p>
        </div>
        <div className="bg-white p-4 sm:p-5 flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-medium text-farm-slate block">
              Delivered
            </span>
            <p className="font-serif text-2xl font-bold text-farm-emerald tabular-nums mt-0.5">
              {counts.DELIVERED}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRiderFormOpen(false);
              setFleetModalOpen(true);
            }}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold shrink-0 hover:bg-farm-emerald transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-farm-turmeric" aria-hidden="true" />
            <span>Riders ({riders.length})</span>
          </button>
        </div>
      </section>

      {/* Quick Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            { id: "ALL", label: "All drops", count: counts.ALL },
            { id: "UNASSIGNED", label: "Unassigned", count: counts.UNASSIGNED },
            { id: "READY", label: "Ready / Packed", count: counts.READY },
            {
              id: "OUT_FOR_DELIVERY",
              label: "Out for delivery",
              count: counts.OUT_FOR_DELIVERY,
            },
            { id: "DELIVERED", label: "Delivered", count: counts.DELIVERED },
            { id: "FAILED", label: "Failed", count: counts.FAILED },
          ] as { id: DispatchFilterTab; label: string; count: number }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveTab(tab.id)}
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

      {/* Search + Zone Filter Bar */}
      <section className="rounded-2xl bg-white border border-farm-border p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="relative sm:col-span-8">
          <label htmlFor="dispatch-search" className="sr-only">
            Search drops by order ref, recipient, address, or rider
          </label>
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            id="dispatch-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search #ref, recipient, street, or rider..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear dispatch search"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="sm:col-span-4">
          <label htmlFor="dispatch-zone-filter" className="sr-only">
            Filter by Abuja zone
          </label>
          <select
            id="dispatch-zone-filter"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
          >
            <option value="ALL">All Abuja zones</option>
            {zones.map((z) => (
              <option key={z.id} value={z.name}>
                {z.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Zone Batches or Empty Filter State */}
      {groupedByZone.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-10 text-center space-y-3">
          <p className="font-serif text-xl font-semibold text-farm-forest">
            No deliveries in this dispatch view
          </p>
          <p className="text-sm text-farm-slate">
            Clear your search or switch back to All drops to see every Abuja
            zone batch.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setActiveTab("ALL");
                setZoneFilter("ALL");
                setSearch("");
              }}
              className="min-h-[40px] px-5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByZone.map(([zoneName, drops]) => {
            const readyWithRiderCount = drops.filter(
              (d) =>
                Boolean(d.riderName) &&
                (d.status === "PACKED" ||
                  d.status === "LOCKED_FOR_PROCUREMENT" ||
                  d.status === "SCHEDULED")
            ).length;

            return (
              <section
                key={zoneName}
                className="rounded-2xl bg-white border border-farm-border overflow-hidden"
              >
                <div className="px-5 sm:px-6 py-4 bg-farm-cream/70 border-b border-farm-border flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <MapPin
                      className="w-4 h-4 text-farm-emerald shrink-0"
                      aria-hidden="true"
                    />
                    <h2 className="font-serif text-xl font-semibold text-farm-forest">
                      {zoneName}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-farm-border text-xs font-semibold text-farm-forest tabular-nums">
                      {drops.length} drop{drops.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setAssignTarget({
                          mode: "ZONE",
                          zoneName,
                        })
                      }
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                    >
                      Assign Rider to Batch
                    </button>

                    {readyWithRiderCount > 0 &&
                      (confirmBatchZone === zoneName ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              handleDispatchBatchOut(zoneName);
                              setConfirmBatchZone(null);
                            }}
                            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold hover:bg-farm-emerald transition-colors"
                          >
                            <Check
                              className="w-3.5 h-3.5 text-farm-turmeric"
                              aria-hidden="true"
                            />
                            <span>Confirm Batch ({readyWithRiderCount})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmBatchZone(null)}
                            className="min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold text-farm-slate hover:text-farm-forest"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmBatchZone(zoneName)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold hover:bg-farm-emerald transition-colors"
                        >
                          <Send
                            className="w-3.5 h-3.5 text-farm-turmeric"
                            aria-hidden="true"
                          />
                          <span>Dispatch Batch ({readyWithRiderCount})</span>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="divide-y divide-farm-border">
                  {drops.map((drop) => (
                    <div
                      key={drop.instanceId}
                      className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/orders?ref=${encodeURIComponent(drop.orderRef)}`}
                            className="text-xs font-bold text-farm-forest hover:text-farm-emerald hover:underline tabular-nums"
                          >
                            #{drop.orderRef}
                          </Link>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              drop.status === "DELIVERED"
                                ? "bg-farm-forest text-white"
                                : drop.status === "OUT_FOR_DELIVERY"
                                  ? "bg-farm-turmeric text-farm-deep"
                                  : drop.status === "FAILED"
                                    ? "bg-farm-terracotta text-white"
                                    : "bg-farm-mist text-farm-emerald"
                            }`}
                          >
                            {formatDispatchStatus(drop.status)}
                          </span>
                          <span className="text-xs text-farm-slate">
                            {drop.scheduledDateLabel} ({drop.slotLabel})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <p className="font-semibold text-sm text-farm-forest">
                            {drop.recipientName}
                          </p>
                          <a
                            href={`tel:${drop.recipientPhone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-farm-emerald hover:underline"
                          >
                            <Phone className="w-3 h-3" aria-hidden="true" />
                            <span>{drop.recipientPhone}</span>
                          </a>
                        </div>

                        <p className="text-xs text-farm-charcoal">
                          {drop.streetAddress} (Landmark: {drop.landmark})
                        </p>
                        {drop.gatePassNote && (
                          <p className="text-xs text-farm-slate">
                            Gate note: {drop.gatePassNote}
                          </p>
                        )}
                        <p className="text-xs font-semibold flex items-center gap-1.5">
                          <Truck
                            className="w-3.5 h-3.5 text-farm-emerald"
                            aria-hidden="true"
                          />
                          <span
                            className={
                              drop.riderName
                                ? "text-farm-emerald"
                                : "text-farm-terracotta"
                            }
                          >
                            {drop.riderName
                              ? `Rider: ${drop.riderName}`
                              : "No rider assigned"}
                          </span>
                        </p>
                      </div>

                      {/* Rider & Explicit Status Edit Controls */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {editingStatusId === drop.instanceId ? (
                          <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-farm-cream border border-farm-border">
                            <label
                              htmlFor={`status-select-${drop.instanceId}`}
                              className="sr-only"
                            >
                              Select new delivery status for #{drop.orderRef}
                            </label>
                            <select
                              id={`status-select-${drop.instanceId}`}
                              value={pendingStatus}
                              onChange={(e) =>
                                setPendingStatus(
                                  e.target.value as FulfilmentStatus
                                )
                              }
                              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald"
                            >
                              {DISPATCH_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={pendingStatus === drop.status}
                              onClick={() => {
                                handleUpdateStatus(drop, pendingStatus);
                                setEditingStatusId(null);
                              }}
                              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                                pendingStatus === "FAILED"
                                  ? "bg-farm-terracotta text-white hover:opacity-90"
                                  : "bg-farm-forest text-white hover:bg-farm-emerald"
                              }`}
                            >
                              <Check
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Confirm</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStatusId(null)}
                              className="min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-semibold text-farm-slate hover:text-farm-forest"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            {drop.status !== "DELIVERED" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setAssignTarget({
                                    mode: "INSTANCE",
                                    zoneName: drop.zoneName,
                                    orderId: drop.orderId,
                                    orderRef: drop.orderRef,
                                    instanceId: drop.instanceId,
                                    currentRider: drop.riderName,
                                    isCustomerOrder: drop.isCustomerOrder,
                                  })
                                }
                                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                              >
                                {drop.riderName
                                  ? "Change Rider"
                                  : "Assign Rider"}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setEditingStatusId(drop.instanceId);
                                setPendingStatus(drop.status);
                              }}
                              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                            >
                              <Pencil
                                className="w-3.5 h-3.5 text-farm-emerald"
                                aria-hidden="true"
                              />
                              <span>Edit Status</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Rider Assignment Modal */}
      <RiderAssignModal
        isOpen={Boolean(assignTarget)}
        title={
          assignTarget?.mode === "ZONE"
            ? `Assign Rider to ${assignTarget.zoneName}`
            : `Assign Rider to #${assignTarget?.orderRef || ""}`
        }
        subtitle={
          assignTarget?.mode === "ZONE"
            ? `Select an Abuja rider to handle all eligible drops in ${assignTarget.zoneName} for this cycle.`
            : "Choose an Abuja dispatch rider for this delivery drop."
        }
        targetZoneName={assignTarget?.zoneName}
        initialRiderName={assignTarget?.currentRider}
        riderLoadMap={riderLoadMap}
        onClose={() => setAssignTarget(null)}
        onAssign={handleConfirmAssign}
      />

      {/* Manage Abuja Riders Fleet Modal */}
      <Modal
        isOpen={fleetModalOpen}
        onClose={() => setFleetModalOpen(false)}
        eyebrow="Abuja Dispatch Fleet"
        title="Manage Delivery Riders"
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {!riderFormOpen ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-farm-slate">
                  Add, edit, or remove riders assigned to Abuja harvest routes.
                </p>
                <button
                  type="button"
                  onClick={openAddRiderForm}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add rider</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {riders.map((rider) => {
                  const load = riderLoadMap[rider.name] || 0;
                  const isConfirmingRemove = confirmRemoveRiderId === rider.id;
                  return (
                    <div
                      key={rider.id}
                      className="p-3.5 rounded-xl bg-farm-cream border border-farm-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-farm-forest">
                            {rider.name}
                          </p>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-farm-border text-[11px] font-semibold text-farm-emerald tabular-nums">
                            {load} active
                          </span>
                        </div>
                        <p className="text-xs text-farm-slate">
                          {rider.vehicle} ({rider.phone})
                        </p>
                        <p className="text-[11px] text-farm-forest font-medium">
                          Zones: {rider.assignedZones.join(", ")}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditRiderForm(rider)}
                          className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>

                        {isConfirmingRemove ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                removeRider(rider.id);
                                setConfirmRemoveRiderId(null);
                                showToast(`Removed ${rider.name} from fleet.`);
                              }}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveRiderId(null)}
                              className="min-h-[38px] px-2 text-xs font-semibold text-farm-slate"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveRiderId(rider.id)}
                            aria-label={`Remove ${rider.name}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-xl text-farm-terracotta hover:bg-farm-terracottaTint"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <form onSubmit={handleSaveRider} noValidate className="space-y-4">
              {riderFormError && (
                <div
                  id="rider-form-err"
                  role="alert"
                  className="p-3 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
                >
                  {riderFormError}
                </div>
              )}

              <div>
                <label
                  htmlFor="rider-name-input"
                  className="block text-xs font-bold text-farm-forest mb-1.5"
                >
                  Rider full name *
                </label>
                <input
                  id="rider-name-input"
                  type="text"
                  value={riderNameInput}
                  aria-invalid={Boolean(riderFormError)}
                  aria-describedby={
                    riderFormError ? "rider-form-err" : undefined
                  }
                  onChange={(e) => {
                    setRiderNameInput(e.target.value);
                    if (riderFormError) setRiderFormError(null);
                  }}
                  placeholder="e.g. Samuel Adeyemi"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="rider-phone-input"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Phone number (+234) *
                  </label>
                  <div className="flex min-h-[44px] rounded-xl bg-farm-cream border border-farm-border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25">
                    <span className="px-3 py-2 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center shrink-0">
                      +234
                    </span>
                    <input
                      id="rider-phone-input"
                      type="tel"
                      value={riderPhoneInput}
                      aria-invalid={Boolean(riderFormError)}
                      aria-describedby={
                        riderFormError ? "rider-form-err" : undefined
                      }
                      onChange={(e) => {
                        setRiderPhoneInput(
                          normalizeNigerianPhone(e.target.value)
                        );
                        if (riderFormError) setRiderFormError(null);
                      }}
                      placeholder="803 555 0194"
                      className="w-full px-3 py-2 bg-transparent text-base sm:text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rider-vehicle-input"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Vehicle / Bike *
                  </label>
                  <input
                    id="rider-vehicle-input"
                    type="text"
                    value={riderVehicleInput}
                    aria-invalid={Boolean(riderFormError)}
                    aria-describedby={
                      riderFormError ? "rider-form-err" : undefined
                    }
                    onChange={(e) => {
                      setRiderVehicleInput(e.target.value);
                      if (riderFormError) setRiderFormError(null);
                    }}
                    placeholder="e.g. Insulated Van #05"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-farm-forest">
                  Preferred Abuja zones
                </span>
                <div className="flex flex-wrap gap-2">
                  {zones.map((z) => {
                    const selected = riderZonesInput.includes(z.name);
                    return (
                      <button
                        key={z.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleRiderZone(z.name)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          selected
                            ? "bg-farm-forest text-white border-farm-forest"
                            : "bg-farm-cream text-farm-forest border-farm-border hover:border-farm-emerald"
                        }`}
                      >
                        {z.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-farm-border flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRiderFormOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate"
                >
                  Back to fleet
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold"
                >
                  {editingRiderId ? "Save rider" : "Add rider"}
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
}
