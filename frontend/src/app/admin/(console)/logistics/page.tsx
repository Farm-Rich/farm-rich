"use client";

import { useState } from "react";
import { Clock, Lock, MapPin, Pencil, Plus } from "lucide-react";
import type { DeliverySlot, DeliveryZone } from "@/lib/catalogData";
import {
  formatKoboToNaira,
  formatKoboToNairaInput,
  formatNairaInput,
  parseNairaInputToKobo,
} from "@/lib/format";
import { useAdminStore } from "@/store/useAdminStore";
import { useCartStore } from "@/store/useCartStore";
import { Modal } from "@/components/ui/Modal";

const ZONE_TIERS = [
  "Central Abuja Tier",
  "Mainland Metro Tier",
  "Airport Corridor Tier",
  "Extended Abuja Tier",
] as const;

export default function AdminLogisticsPage() {
  const zones = useAdminStore((s) => s.zones);
  const slots = useAdminStore((s) => s.slots);
  const cutoffRuleDay = useAdminStore((s) => s.cutoffRuleDay);
  const cutoffRuleTime = useAdminStore((s) => s.cutoffRuleTime);
  const updateZone = useAdminStore((s) => s.updateZone);
  const addZone = useAdminStore((s) => s.addZone);
  const updateSlot = useAdminStore((s) => s.updateSlot);
  const addSlot = useAdminStore((s) => s.addSlot);
  const showToast = useCartStore((s) => s.showToast);

  const [confirmFullSlotId, setConfirmFullSlotId] = useState<string | null>(
    null
  );

  // Delivery Window Modal State
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotDayOfWeek, setSlotDayOfWeek] =
    useState<DeliverySlot["dayOfWeek"]>("SATURDAY");
  const [slotDayLabel, setSlotDayLabel] = useState("");
  const [slotTimeWindow, setSlotTimeWindow] = useState("");
  const [slotMaxCap, setSlotMaxCap] = useState("30");
  const [slotLeft, setSlotLeft] = useState("10");
  const [slotNote, setSlotNote] = useState("");
  const [slotError, setSlotError] = useState<string | null>(null);

  // Abuja Zone Modal State
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState("");
  const [zoneTier, setZoneTier] = useState<string>(ZONE_TIERS[0]);
  const [zoneFeeNaira, setZoneFeeNaira] = useState("1,500");
  const [zoneActive, setZoneActive] = useState(true);
  const [zoneError, setZoneError] = useState<string | null>(null);

  function openCreateSlotModal() {
    setEditingSlotId(null);
    setSlotDayOfWeek("SATURDAY");
    setSlotDayLabel("This Saturday");
    setSlotTimeWindow("4:00 PM - 7:00 PM");
    setSlotMaxCap("20");
    setSlotLeft("20");
    setSlotNote("Evening Harvest Drop");
    setSlotError(null);
    setSlotModalOpen(true);
  }

  function openEditSlotModal(slot: DeliverySlot) {
    setEditingSlotId(slot.id);
    setSlotDayOfWeek(slot.dayOfWeek);
    setSlotDayLabel(slot.dayLabel);
    setSlotTimeWindow(slot.timeWindow);
    setSlotMaxCap(String(slot.maxCapacity));
    setSlotLeft(String(slot.slotsLeft));
    setSlotNote(slot.note);
    setSlotError(null);
    setSlotModalOpen(true);
  }

  function handleSaveSlot(e: React.FormEvent) {
    e.preventDefault();
    if (slotDayLabel.trim().length < 2) {
      setSlotError("Enter a day label (e.g. This Saturday).");
      document.getElementById("slot-day-label")?.focus();
      return;
    }
    if (slotTimeWindow.trim().length < 4) {
      setSlotError("Enter a delivery time window (e.g. 8:00 AM - 12:00 PM).");
      document.getElementById("slot-time-window")?.focus();
      return;
    }
    const maxCap = Number(slotMaxCap);
    const left = Number(slotLeft);
    if (!Number.isFinite(maxCap) || maxCap < 1) {
      setSlotError("Max capacity must be at least 1.");
      document.getElementById("slot-max-cap")?.focus();
      return;
    }
    if (!Number.isFinite(left) || left < 0 || left > maxCap) {
      setSlotError(`Open slots must be between 0 and ${maxCap}.`);
      document.getElementById("slot-open-left")?.focus();
      return;
    }
    setSlotError(null);

    const payload = {
      dayOfWeek: slotDayOfWeek,
      dayLabel: slotDayLabel.trim(),
      timeWindow: slotTimeWindow.trim(),
      maxCapacity: Math.trunc(maxCap),
      slotsLeft: Math.trunc(left),
      status: (Math.trunc(left) === 0 ? "full" : "open") as "open" | "full",
      note: slotNote.trim() || "Scheduled Abuja Harvest Drop",
    };

    if (editingSlotId) {
      updateSlot(editingSlotId, payload);
      showToast(`Updated ${payload.dayLabel} (${payload.timeWindow}).`);
    } else {
      addSlot(payload);
      showToast(`Added ${payload.dayLabel} (${payload.timeWindow}).`);
    }
    setSlotModalOpen(false);
  }

  function openCreateZoneModal() {
    setEditingZoneId(null);
    setZoneName("");
    setZoneTier(ZONE_TIERS[1]);
    setZoneFeeNaira("2,000");
    setZoneActive(true);
    setZoneError(null);
    setZoneModalOpen(true);
  }

  function openEditZoneModal(zone: DeliveryZone) {
    setEditingZoneId(zone.id);
    setZoneName(zone.name);
    setZoneTier(zone.tierName);
    setZoneFeeNaira(formatKoboToNairaInput(zone.deliveryFeeKobo));
    setZoneActive(zone.isActive);
    setZoneError(null);
    setZoneModalOpen(true);
  }

  function handleSaveZone(e: React.FormEvent) {
    e.preventDefault();
    if (zoneName.trim().length < 2) {
      setZoneError("Enter an Abuja zone name (e.g. Guzape or Apo).");
      document.getElementById("zone-modal-name")?.focus();
      return;
    }
    const feeKobo = parseNairaInputToKobo(zoneFeeNaira);
    if (feeKobo < 50000) {
      setZoneError("Enter a valid per-drop delivery fee (at least ₦500).");
      document.getElementById("zone-modal-fee")?.focus();
      return;
    }
    setZoneError(null);

    const payload = {
      name: zoneName.trim(),
      tierName: zoneTier,
      deliveryFeeKobo: feeKobo,
      isActive: zoneActive,
    };

    if (editingZoneId) {
      updateZone(editingZoneId, payload);
      showToast(`Updated ${payload.name} (${formatKoboToNaira(payload.deliveryFeeKobo)}).`);
    } else {
      addZone(payload);
      showToast(`Added ${payload.name} to Abuja launch zones.`);
    }
    setZoneModalOpen(false);
  }

  return (
    <div className="space-y-6">
      {/* Locked Weekly Cut-Off Governance Strip */}
      <section className="rounded-2xl bg-farm-forest text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-white/10 text-farm-turmeric flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-semibold text-white">
              Weekly Cut-Off Rule: {cutoffRuleDay}, {cutoffRuleTime}
            </h2>
            <p className="text-xs sm:text-sm text-farm-cream/80 leading-relaxed max-w-2xl">
              Evaluated server-side in Africa/Lagos (UTC+1). Once Thursday 6:00
              PM WAT passes, active cycle orders lock for market procurement and
              new checkouts roll forward to the next eligible Abuja harvest.
            </p>
          </div>
        </div>
        <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-farm-turmeric shrink-0">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>System Invariant</span>
        </span>
      </section>

      {/* Abuja Delivery Windows & Capacity Controls (Read-Only Cards + Explicit Edit / Add) */}
      <section className="rounded-2xl bg-white border border-farm-border p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-farm-forest">
              Delivery Windows &amp; Capacity Caps
            </h2>
            <p className="text-xs sm:text-sm text-farm-slate mt-0.5">
              Cap bookings per Abuja delivery window so riders arrive strictly
              within promised hours.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateSlotModal}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add window</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {slots.map((slot) => {
            const isFull = slot.status === "full" || slot.slotsLeft === 0;
            const isConfirmingFull = confirmFullSlotId === slot.id;
            const booked = Math.max(0, slot.maxCapacity - slot.slotsLeft);
            const pct = Math.min(
              100,
              Math.round((booked / Math.max(1, slot.maxCapacity)) * 100)
            );

            return (
              <article
                key={slot.id}
                className="p-4 sm:p-5 rounded-xl bg-farm-cream/70 border border-farm-border flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-lg font-semibold text-farm-forest">
                        {slot.dayLabel}
                      </p>
                      <p className="text-xs text-farm-slate">
                        {slot.timeWindow}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                        isFull
                          ? "bg-farm-terracottaTint text-farm-terracotta"
                          : "bg-farm-mist text-farm-emerald"
                      }`}
                    >
                      {isFull ? "Full" : "Open"}
                    </span>
                  </div>

                  {/* Clean Read-Only Capacity Readout */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-farm-slate">Booked capacity</span>
                      <span className="font-bold text-farm-forest tabular-nums">
                        {booked} / {slot.maxCapacity} ({slot.slotsLeft} open)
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
                    <p className="text-[11px] text-farm-slate">{slot.note}</p>
                  </div>
                </div>

                {/* Explicit Edit & Status Actions */}
                <div className="pt-3 border-t border-farm-border flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditSlotModal(slot)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {isFull ? (
                    <button
                      type="button"
                      onClick={() => {
                        updateSlot(slot.id, {
                          status: "open",
                          slotsLeft: Math.min(5, slot.maxCapacity),
                        });
                        showToast(
                          `Reopened ${slot.dayLabel} (${slot.timeWindow}).`
                        );
                      }}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold bg-farm-forest text-white transition-colors"
                    >
                      Reopen (+5)
                    </button>
                  ) : isConfirmingFull ? (
                    <div className="flex-1 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          updateSlot(slot.id, { status: "full", slotsLeft: 0 });
                          setConfirmFullSlotId(null);
                          showToast(
                            `Closed ${slot.dayLabel} (${slot.timeWindow}) as Full.`
                          );
                        }}
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                      >
                        Confirm Full
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmFullSlotId(null)}
                        className="min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold text-farm-slate hover:text-farm-forest"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmFullSlotId(slot.id)}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold bg-white text-farm-terracotta border border-farm-terracotta/35 hover:bg-farm-terracottaTint transition-colors"
                    >
                      Mark Full
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Abuja Delivery Zones & Per-Drop Fees (Read-Only Rows + Explicit Edit / Add) */}
      <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-farm-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-farm-emerald" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-farm-forest">
              Abuja Launch Zones &amp; Per-Drop Fees ({zones.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={openCreateZoneModal}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add zone</span>
          </button>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-farm-cream/75 border-b border-farm-border text-xs text-farm-slate">
                <th className="py-3 px-5 font-semibold">Zone</th>
                <th className="py-3 px-4 font-semibold">Tier</th>
                <th className="py-3 px-4 font-semibold">Per-Drop Fee</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-farm-border">
              {zones.map((zone) => (
                <tr key={zone.id} className="hover:bg-farm-cream/40">
                  <td className="py-3.5 px-5 font-semibold text-farm-forest">
                    {zone.name}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-farm-slate">
                    {zone.tierName}
                  </td>
                  <td className="py-3.5 px-4 font-serif text-base font-bold text-farm-forest tabular-nums">
                    {formatKoboToNaira(zone.deliveryFeeKobo)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        zone.isActive
                          ? "bg-farm-mist text-farm-emerald"
                          : "bg-farm-terracottaTint text-farm-terracotta"
                      }`}
                    >
                      {zone.isActive ? "Active" : "Paused"}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditZoneModal(zone)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateZone(zone.id, { isActive: !zone.isActive });
                          showToast(
                            `${zone.name} is now ${!zone.isActive ? "active" : "paused"}.`
                          );
                        }}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          zone.isActive
                            ? "bg-white border border-farm-border text-farm-slate hover:text-farm-terracotta hover:border-farm-terracotta/40"
                            : "bg-farm-forest text-white"
                        }`}
                      >
                        {zone.isActive ? "Pause" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Zone Cards (Zero Sideways Scroll) */}
        <div className="md:hidden divide-y divide-farm-border">
          {zones.map((zone) => (
            <div key={zone.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-farm-forest">
                    {zone.name}
                  </p>
                  <p className="text-xs text-farm-slate">{zone.tierName}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                    zone.isActive
                      ? "bg-farm-mist text-farm-emerald"
                      : "bg-farm-terracottaTint text-farm-terracotta"
                  }`}
                >
                  {zone.isActive ? "Active" : "Paused"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="font-serif text-lg font-bold text-farm-forest tabular-nums">
                  {formatKoboToNaira(zone.deliveryFeeKobo)}/drop
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditZoneModal(zone)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border text-xs font-bold text-farm-forest"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateZone(zone.id, { isActive: !zone.isActive });
                      showToast(
                        `${zone.name} is now ${!zone.isActive ? "active" : "paused"}.`
                      );
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold ${
                      zone.isActive
                        ? "bg-white border border-farm-border text-farm-slate"
                        : "bg-farm-forest text-white"
                    }`}
                  >
                    {zone.isActive ? "Pause" : "Activate"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add / Edit Delivery Window Modal */}
      <Modal
        isOpen={slotModalOpen}
        onClose={() => setSlotModalOpen(false)}
        eyebrow="Abuja Schedule"
        title={
          editingSlotId ? "Edit Delivery Window" : "Add Delivery Window"
        }
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveSlot} noValidate className="space-y-4">
          {slotError && (
            <div
              id="slot-modal-err"
              role="alert"
              className="p-3 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
            >
              {slotError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="slot-day-week"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Dispatch day *
              </label>
              <select
                id="slot-day-week"
                value={slotDayOfWeek}
                onChange={(e) => {
                  const next = e.target.value as DeliverySlot["dayOfWeek"];
                  setSlotDayOfWeek(next);
                  if (!editingSlotId) {
                    setSlotDayLabel(
                      next === "SATURDAY" ? "This Saturday" : "Next Wednesday"
                    );
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
              >
                <option value="SATURDAY">Saturday</option>
                <option value="WEDNESDAY">Wednesday</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="slot-day-label"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Display label *
              </label>
              <input
                id="slot-day-label"
                type="text"
                value={slotDayLabel}
                aria-invalid={Boolean(slotError)}
                aria-describedby={slotError ? "slot-modal-err" : undefined}
                onChange={(e) => {
                  setSlotDayLabel(e.target.value);
                  if (slotError) setSlotError(null);
                }}
                placeholder="e.g. This Saturday"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="slot-time-window"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Time window *
            </label>
            <input
              id="slot-time-window"
              type="text"
              value={slotTimeWindow}
              aria-invalid={Boolean(slotError)}
              aria-describedby={slotError ? "slot-modal-err" : undefined}
              onChange={(e) => {
                setSlotTimeWindow(e.target.value);
                if (slotError) setSlotError(null);
              }}
              placeholder="e.g. 8:00 AM - 12:00 PM"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="slot-max-cap"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Max capacity *
              </label>
              <input
                id="slot-max-cap"
                type="number"
                min="1"
                max="200"
                value={slotMaxCap}
                aria-invalid={Boolean(slotError)}
                aria-describedby={slotError ? "slot-modal-err" : undefined}
                onChange={(e) => {
                  setSlotMaxCap(e.target.value);
                  if (slotError) setSlotError(null);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-bold text-farm-forest tabular-nums focus:border-farm-emerald"
              />
            </div>
            <div>
              <label
                htmlFor="slot-open-left"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Slots open *
              </label>
              <input
                id="slot-open-left"
                type="number"
                min="0"
                max="200"
                value={slotLeft}
                aria-invalid={Boolean(slotError)}
                aria-describedby={slotError ? "slot-modal-err" : undefined}
                onChange={(e) => {
                  setSlotLeft(e.target.value);
                  if (slotError) setSlotError(null);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-bold text-farm-forest tabular-nums focus:border-farm-emerald"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="slot-note"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Short note
            </label>
            <input
              id="slot-note"
              type="text"
              value={slotNote}
              onChange={(e) => setSlotNote(e.target.value)}
              placeholder="e.g. Morning Harvest Drop (Most Popular)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
            />
          </div>

          <div className="pt-3 border-t border-farm-border flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setSlotModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold"
            >
              {editingSlotId ? "Save window" : "Add window"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Abuja Zone Modal */}
      <Modal
        isOpen={zoneModalOpen}
        onClose={() => setZoneModalOpen(false)}
        eyebrow="Abuja Coverage"
        title={editingZoneId ? "Edit Abuja Zone" : "Add Abuja Zone"}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveZone} noValidate className="space-y-4">
          {zoneError && (
            <div
              id="zone-modal-err"
              role="alert"
              className="p-3 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
            >
              {zoneError}
            </div>
          )}

          <div>
            <label
              htmlFor="zone-modal-name"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Abuja zone / district name *
            </label>
            <input
              id="zone-modal-name"
              type="text"
              value={zoneName}
              aria-invalid={Boolean(zoneError)}
              aria-describedby={zoneError ? "zone-modal-err" : undefined}
              onChange={(e) => {
                setZoneName(e.target.value);
                if (zoneError) setZoneError(null);
              }}
              placeholder="e.g. Guzape, Apo, Life Camp"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="zone-modal-tier"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Pricing tier *
              </label>
              <select
                id="zone-modal-tier"
                value={zoneTier}
                onChange={(e) => setZoneTier(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
              >
                {ZONE_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="zone-modal-fee"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Per-drop fee (NGN) *
              </label>
              <div className="flex min-h-[44px] rounded-xl bg-farm-cream border border-farm-border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25">
                <span className="px-3 py-2.5 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center shrink-0">
                  ₦
                </span>
                <input
                  id="zone-modal-fee"
                  type="text"
                  inputMode="numeric"
                  value={zoneFeeNaira}
                  aria-invalid={Boolean(zoneError)}
                  aria-describedby={zoneError ? "zone-modal-err" : undefined}
                  onChange={(e) => {
                    setZoneFeeNaira(formatNairaInput(e.target.value));
                    if (zoneError) setZoneError(null);
                  }}
                  placeholder="2,000"
                  className="w-full px-3 py-2 bg-transparent text-base sm:text-sm font-bold text-farm-forest tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-farm-forest pt-1">
            <input
              type="checkbox"
              checked={zoneActive}
              onChange={(e) => setZoneActive(e.target.checked)}
              className="w-4 h-4 accent-farm-forest rounded"
            />
            <span>Zone is active and selectable at checkout</span>
          </label>

          <div className="pt-3 border-t border-farm-border flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setZoneModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold"
            >
              {editingZoneId ? "Save zone" : "Add zone"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
