"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Lock,
  MapPin,
  Pause,
  Pencil,
  Play,
  Truck,
} from "lucide-react";
import {
  ABUJA_ZONES,
  DELIVERY_SLOTS,
  type FulfilmentInstance,
} from "@/lib/catalogData";
import { isBeforeCutoffWAT } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

interface FulfilmentInstanceRowProps {
  orderId: string;
  orderRef: string;
  boxName: string;
  totalWeeks: number;
  instance: FulfilmentInstance;
}

const MILESTONES = [
  { key: "SCHEDULED", label: "Scheduled" },
  { key: "PACKED", label: "Packed" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

function getMilestoneStep(status: FulfilmentInstance["status"]): number {
  switch (status) {
    case "SCHEDULED":
    case "LOCKED_FOR_PROCUREMENT":
      return 0;
    case "PACKED":
      return 1;
    case "OUT_FOR_DELIVERY":
      return 2;
    case "DELIVERED":
      return 3;
    default:
      return -1;
  }
}

function formatCutoffLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Thursday 6:00 PM WAT";
  const formatted = new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "Africa/Lagos",
  }).format(date);
  return `${formatted}, 6:00 PM WAT`;
}

function formatStatusLabel(status: FulfilmentInstance["status"]): string {
  switch (status) {
    case "SCHEDULED":
      return "Scheduled";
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
      return "Delivery failed";
    default:
      return status;
  }
}

export function FulfilmentInstanceRow({
  orderId,
  orderRef,
  boxName,
  totalWeeks,
  instance,
}: FulfilmentInstanceRowProps) {
  const savedAddresses = useAuthStore((s) => s.savedAddresses);
  const updateFulfilmentBeforeCutoff = useAuthStore(
    (s) => s.updateFulfilmentBeforeCutoff
  );
  const togglePauseFulfilmentBeforeCutoff = useAuthStore(
    (s) => s.togglePauseFulfilmentBeforeCutoff
  );
  const showToast = useCartStore((s) => s.showToast);

  const canModify =
    (instance.status === "SCHEDULED" || instance.status === "PAUSED") &&
    isBeforeCutoffWAT(instance.cutoffTimestamp);
  const isPaused = instance.status === "PAUSED";
  const isFailed = instance.status === "FAILED";
  const currentStep = getMilestoneStep(instance.status);

  const [isEditing, setIsEditing] = useState(false);
  const [slotId, setSlotId] = useState(instance.slotId);
  const [streetAddress, setStreetAddress] = useState(instance.streetAddress);
  const [zoneId, setZoneId] = useState(
    ABUJA_ZONES.find((z) => z.name === instance.zoneName)?.id || "maitama"
  );

  // Split "Sat, Dec 5" into weekday + month/day for the editorial date badge
  const dateParts = instance.scheduledDateLabel.split(",").map((p) => p.trim());
  const weekdayPart = dateParts[0] || "SAT";
  const dayPart = dateParts[1] || instance.scheduledDateLabel;

  function handleSave() {
    const result = updateFulfilmentBeforeCutoff(orderId, instance.id, {
      slotId,
      streetAddress: streetAddress.trim(),
      zoneId,
    });
    if (!result.ok) {
      showToast(result.reason || "Unable to update delivery instance.");
      return;
    }
    setIsEditing(false);
    showToast(
      `Updated Week ${instance.weekNumber} delivery for #${orderRef} before cut-off.`
    );
  }

  function handleTogglePause() {
    const result = togglePauseFulfilmentBeforeCutoff(orderId, instance.id);
    if (!result.ok) {
      showToast(result.reason || "Unable to pause this delivery.");
      return;
    }
    setIsEditing(false);
    showToast(
      result.nextStatus === "PAUSED"
        ? `Week ${instance.weekNumber} paused before Thursday 6:00 PM WAT cut-off.`
        : `Week ${instance.weekNumber} resumed and scheduled for Abuja delivery.`
    );
  }

  return (
    <article
      className={`rounded-2xl bg-white border overflow-hidden transition-colors ${
        isPaused
          ? "border-farm-turmeric/65 bg-farm-cream/40"
          : "border-farm-border"
      }`}
    >
      <div className="p-5 sm:p-6 space-y-5">
        {/* Top Row: Date Ticket + Order Info + Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            {/* Editorial Date Ticket */}
            <div
              className={`w-16 sm:w-20 rounded-2xl border text-center py-2.5 px-2 shrink-0 ${
                instance.status === "DELIVERED"
                  ? "bg-farm-forest text-white border-farm-forest"
                  : isPaused
                    ? "bg-farm-turmeric/15 text-farm-forest border-farm-turmeric/40"
                    : "bg-farm-mist text-farm-forest border-farm-sage/30"
              }`}
            >
              <span
                className={`text-[10px] font-extrabold uppercase tracking-wider block ${
                  instance.status === "DELIVERED"
                    ? "text-farm-turmeric"
                    : "text-farm-emerald"
                }`}
              >
                {weekdayPart}
              </span>
              <span className="font-serif text-base sm:text-lg font-bold block leading-tight mt-0.5">
                {dayPart}
              </span>
              <span
                className={`text-[10px] font-semibold block mt-0.5 ${
                  instance.status === "DELIVERED"
                    ? "text-farm-cream/75"
                    : "text-farm-slate"
                }`}
              >
                Wk {instance.weekNumber}/{totalWeeks}
              </span>
            </div>

            {/* Delivery Details */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-farm-slate tabular-nums">
                  Order #{orderRef}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    instance.status === "DELIVERED"
                      ? "bg-farm-forest text-white"
                      : instance.status === "SCHEDULED"
                        ? "bg-farm-mist text-farm-emerald"
                        : isPaused
                          ? "bg-farm-turmeric/25 text-farm-deep"
                          : "bg-farm-terracottaTint text-farm-terracotta"
                  }`}
                >
                  {formatStatusLabel(instance.status)}
                </span>
                {instance.riderName && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-farm-slate">
                    <Truck className="w-3 h-3 text-farm-emerald" />
                    <span>{instance.riderName}</span>
                  </span>
                )}
              </div>

              <h3 className="font-serif text-lg sm:text-xl font-semibold text-farm-forest leading-snug">
                {boxName}
              </h3>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-farm-slate">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-farm-emerald shrink-0" />
                  <strong className="text-farm-forest">
                    {instance.slotLabel}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-farm-emerald shrink-0" />
                  <span>
                    {instance.zoneName}, {instance.streetAddress}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Right Self-Service Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-0 lg:pl-4">
            {canModify ? (
              <>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors ${
                    isPaused
                      ? "bg-farm-forest text-white border-farm-forest hover:bg-farm-emerald"
                      : "bg-white border-farm-border text-farm-slate hover:border-farm-turmeric hover:text-farm-forest"
                  }`}
                >
                  {isPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Resume Week</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause Week</span>
                    </>
                  )}
                </button>

                {!isPaused && (
                  <button
                    type="button"
                    onClick={() => setIsEditing((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-farm-mist border border-farm-sage/35 text-farm-forest hover:bg-farm-forest hover:text-white text-xs font-bold transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>
                      {isEditing ? "Close Editor" : "Edit Slot / Address"}
                    </span>
                  </button>
                )}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-xs font-semibold text-farm-slate">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {instance.status === "DELIVERED"
                    ? "Delivery Completed"
                    : "Locked After Thu 6PM WAT"}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Status-Based Dispatch Milestone Stepper (MVP 1: No Live GPS) */}
        {!isPaused && !isFailed && (
          <div className="pt-4 border-t border-farm-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <ol className="flex items-center flex-wrap gap-2 sm:gap-3">
              {MILESTONES.map((step, idx) => {
                const done = currentStep >= idx;
                const isCurrent = currentStep === idx;
                return (
                  <li key={step.key} className="flex items-center gap-2">
                    {idx > 0 && (
                      <span
                        aria-hidden="true"
                        className={`hidden sm:inline-block w-5 h-0.5 rounded-full ${
                          done ? "bg-farm-emerald" : "bg-farm-border"
                        }`}
                      />
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        isCurrent
                          ? "bg-farm-forest text-white"
                          : done
                            ? "bg-farm-mist text-farm-emerald"
                            : "bg-farm-cream text-farm-slate border border-farm-border/80"
                      }`}
                    >
                      {done && <Check className="w-3 h-3" />}
                      <span>{step.label}</span>
                    </span>
                  </li>
                );
              })}
            </ol>

            {canModify && (
              <span className="text-[11px] text-farm-slate">
                Editable until{" "}
                <strong className="text-farm-forest">
                  {formatCutoffLabel(instance.cutoffTimestamp)}
                </strong>
              </span>
            )}
          </div>
        )}

        {isPaused && (
          <div className="p-3 rounded-2xl bg-farm-turmeric/15 border border-farm-turmeric/35 text-xs text-farm-forest font-medium">
            This week&apos;s delivery is paused. Click{" "}
            <strong>Resume Week</strong> before{" "}
            <strong>{formatCutoffLabel(instance.cutoffTimestamp)}</strong> if
            you want it included in this harvest cycle.
          </div>
        )}

        {/* Inline Pre-Cut-Off Slot & Address Editor */}
        {isEditing && canModify && !isPaused && (
          <div className="p-4 sm:p-5 rounded-2xl bg-farm-cream border border-farm-border space-y-4">
            {/* 1-Click Saved Address Chips */}
            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-farm-forest block">
                  Fill from your saved Abuja addresses
                </span>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setZoneId(addr.zoneId);
                        setStreetAddress(addr.streetAddress);
                        showToast(`Loaded "${addr.label}" into editor.`);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-semibold text-farm-forest transition-colors"
                    >
                      {addr.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor={`slot-${instance.id}`}
                  className="block text-xs font-bold text-farm-forest mb-1.5"
                >
                  Open Delivery Window
                </label>
                  <select
                    id={`slot-${instance.id}`}
                    value={slotId}
                    onChange={(e) => setSlotId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald"
                  >
                  {DELIVERY_SLOTS.filter((s) => s.status === "open").map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.dayLabel} ({s.timeWindow}), {s.slotsLeft} slots left
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`zone-${instance.id}`}
                  className="block text-xs font-bold text-farm-forest mb-1.5"
                >
                  Abuja Zone
                </label>
                <select
                  id={`zone-${instance.id}`}
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald"
                >
                  {ABUJA_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`addr-${instance.id}`}
                  className="block text-xs font-bold text-farm-forest mb-1.5"
                >
                  Street Address
                </label>
                <input
                  id={`addr-${instance.id}`}
                  type="text"
                  autoComplete="street-address"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-farm-border text-base sm:text-xs text-farm-charcoal focus:border-farm-emerald"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-farm-border/70">
              <p className="text-[11px] text-farm-slate">
                Free pre-cut-off change allowed until{" "}
                <strong className="text-farm-forest">
                  {formatCutoffLabel(instance.cutoffTimestamp)}
                </strong>
                .
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-farm-cta text-white text-xs font-bold shadow-xs self-start sm:self-auto"
              >
                Save changes
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
