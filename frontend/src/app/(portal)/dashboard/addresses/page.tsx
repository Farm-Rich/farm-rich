"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Home,
  KeyRound,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ABUJA_ZONES, type SavedAddress } from "@/lib/catalogData";
import { AddressFormSchema } from "@/lib/validators";
import { formatKoboToNaira } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { Modal } from "@/components/ui/Modal";

const LABEL_PRESETS = [
  "Home",
  "Office",
  "Parents' Home",
  "Family Gift",
] as const;

function getAddressIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("office") || lower.includes("work")) return Building2;
  if (lower.includes("home") || lower.includes("parent")) return Home;
  return MapPin;
}

export default function DashboardAddressesPage() {
  const savedAddresses = useAuthStore((s) => s.savedAddresses);
  const addSavedAddress = useAuthStore((s) => s.addSavedAddress);
  const updateSavedAddress = useAuthStore((s) => s.updateSavedAddress);
  const removeSavedAddress = useAuthStore((s) => s.removeSavedAddress);
  const setDefaultAddress = useAuthStore((s) => s.setDefaultAddress);
  const setSelectedZoneId = useCartStore((s) => s.setSelectedZoneId);
  const showToast = useCartStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showZoneFees, setShowZoneFees] = useState(false);

  const [label, setLabel] = useState("");
  const [zoneId, setZoneId] = useState("maitama");
  const [streetAddress, setStreetAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [gatePassNote, setGatePassNote] = useState("");
  const [produceHandlingNote, setProduceHandlingNote] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function openCreateModal() {
    setEditingId(null);
    setLabel("");
    setZoneId("maitama");
    setStreetAddress("");
    setLandmark("");
    setGatePassNote("");
    setProduceHandlingNote("");
    setIsDefault(savedAddresses.length === 0);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(addr: SavedAddress) {
    setEditingId(addr.id);
    setLabel(addr.label);
    setZoneId(addr.zoneId);
    setStreetAddress(addr.streetAddress);
    setLandmark(addr.landmark);
    setGatePassNote(addr.gatePassNote);
    setProduceHandlingNote(addr.produceHandlingNote);
    setIsDefault(addr.isDefault);
    setFieldErrors({});
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = AddressFormSchema.safeParse({
      label,
      zoneId,
      streetAddress,
      landmark,
      gatePassNote,
      produceHandlingNote,
      isDefault,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      const idMap: Record<string, string> = {
        label: "modal-addr-label",
        streetAddress: "modal-addr-street",
        landmark: "modal-addr-landmark",
      };
      const firstKey = String(parsed.error.issues[0]?.path[0] || "");
      if (idMap[firstKey]) {
        document.getElementById(idMap[firstKey])?.focus();
      }
      return;
    }

    const payload = {
      label: parsed.data.label,
      zoneId: parsed.data.zoneId,
      streetAddress: parsed.data.streetAddress,
      landmark: parsed.data.landmark,
      gatePassNote: parsed.data.gatePassNote || "",
      produceHandlingNote: parsed.data.produceHandlingNote || "",
      isDefault: isDefault || savedAddresses.length === 0,
    };

    if (editingId) {
      updateSavedAddress(editingId, payload);
      if (payload.isDefault) setSelectedZoneId(payload.zoneId);
      showToast(`Updated "${payload.label}".`);
    } else {
      addSavedAddress(payload);
      if (payload.isDefault) setSelectedZoneId(payload.zoneId);
      showToast(`Saved "${payload.label}" to your Abuja addresses.`);
    }

    setModalOpen(false);
    setEditingId(null);
    setFieldErrors({});
  }

  return (
    <div className="space-y-6">
      {/* Compact Header Action Row (Addresses Lead Immediately) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-farm-slate">
          Save home, office, or family addresses for one-click fill at checkout
          and weekly delivery edits.
        </p>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-farm-cta text-white text-xs sm:text-sm font-bold self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add address</span>
        </button>
      </div>

      {/* Saved Addresses Grid or Empty State */}
      {savedAddresses.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-10 sm:p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-farm-mist text-farm-emerald mx-auto flex items-center justify-center">
            <MapPin className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl font-semibold text-farm-forest">
              No saved addresses yet
            </h2>
            <p className="text-sm text-farm-slate max-w-md mx-auto leading-relaxed">
              Add your home, office, or parents&apos; Abuja address with estate
              gate notes so deliveries arrive smoothly every week.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-farm-cta text-white text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Add your first address</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedAddresses.map((addr) => {
            const zone = ABUJA_ZONES.find((z) => z.id === addr.zoneId);
            const Icon = getAddressIcon(addr.label);
            const isConfirmingDelete = confirmDeleteId === addr.id;

            return (
              <article
                key={addr.id}
                className={`rounded-2xl bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 border transition-colors ${
                  addr.isDefault
                    ? "border-2 border-farm-emerald"
                    : "border-farm-border hover:border-farm-sage"
                }`}
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          addr.isDefault
                            ? "bg-farm-forest text-farm-turmeric"
                            : "bg-farm-mist text-farm-emerald"
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-serif text-lg font-semibold text-farm-forest truncate">
                          {addr.label}
                        </h2>
                        <p className="text-xs text-farm-slate">
                          {zone?.name || addr.zoneId}
                          {zone ? `, ${zone.tierName}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {addr.isDefault && (
                        <span className="px-2.5 py-0.5 rounded-full bg-farm-mist text-farm-emerald text-xs font-semibold">
                          Default
                        </span>
                      )}
                      {zone && (
                        <span className="text-xs font-semibold text-farm-forest tabular-nums">
                          {formatKoboToNaira(zone.deliveryFeeKobo)}/drop
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Address Body */}
                  <div className="space-y-2 text-xs sm:text-sm text-farm-charcoal">
                    <p className="font-medium leading-snug">
                      {addr.streetAddress}
                    </p>
                    <p className="text-xs text-farm-slate">
                      <strong className="text-farm-forest">Landmark:</strong>{" "}
                      {addr.landmark}
                    </p>

                    {(addr.gatePassNote || addr.produceHandlingNote) && (
                      <div className="p-3 rounded-xl bg-farm-cream border border-farm-border/80 space-y-1.5 text-xs">
                        {addr.gatePassNote && (
                          <p className="flex items-start gap-2 text-farm-charcoal">
                            <KeyRound className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-farm-forest">
                                Gate note:
                              </strong>{" "}
                              {addr.gatePassNote}
                            </span>
                          </p>
                        )}
                        {addr.produceHandlingNote && (
                          <p className="flex items-start gap-2 text-farm-slate">
                            <Sparkles className="w-3.5 h-3.5 text-farm-turmeric shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-farm-forest">
                                Handling:
                              </strong>{" "}
                              {addr.produceHandlingNote}
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3.5 border-t border-farm-border flex flex-wrap items-center justify-between gap-2">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDefaultAddress(addr.id);
                        setSelectedZoneId(addr.zoneId);
                        showToast(
                          `"${addr.label}" set as default Abuja address.`
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-mist text-farm-forest hover:bg-farm-forest hover:text-white text-xs font-bold transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Set as default</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-farm-emerald">
                      <Check className="w-3.5 h-3.5" />
                      <span>Primary drop-off</span>
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(addr)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-sage text-xs font-bold text-farm-forest transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            removeSavedAddress(addr.id);
                            setConfirmDeleteId(null);
                            showToast(`Removed "${addr.label}".`);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-xl text-xs font-semibold text-farm-slate hover:text-farm-forest"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(addr.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-farm-terracotta hover:bg-farm-terracottaTint transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Quiet Collapsible Abuja Zone Fee Reference (Below Addresses) */}
      <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
        <button
          type="button"
          onClick={() => setShowZoneFees((prev) => !prev)}
          aria-expanded={showZoneFees}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-farm-cream/50 transition-colors"
        >
          <span className="text-xs sm:text-sm font-semibold text-farm-forest">
            Abuja delivery fees by zone
          </span>
          <ChevronDown
            className={`w-4 h-4 text-farm-slate transition-transform ${
              showZoneFees ? "rotate-180" : ""
            }`}
          />
        </button>

        {showZoneFees && (
          <div className="border-t border-farm-border divide-y sm:divide-y-0 sm:divide-x divide-farm-border grid grid-cols-1 sm:grid-cols-3 text-xs">
            <div className="p-4 flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-farm-forest">Central Abuja</p>
                <p className="text-farm-slate mt-0.5">
                  Maitama, Wuse II, Asokoro
                </p>
              </div>
              <span className="font-serif text-base font-bold text-farm-forest tabular-nums">
                ₦1,500
              </span>
            </div>
            <div className="p-4 flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-farm-forest">Mainland Metro</p>
                <p className="text-farm-slate mt-0.5">
                  Gwarinpa, Jabi / Utako
                </p>
              </div>
              <span className="font-serif text-base font-bold text-farm-forest tabular-nums">
                ₦2,000
              </span>
            </div>
            <div className="p-4 flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-farm-forest">
                  Airport Corridor
                </p>
                <p className="text-farm-slate mt-0.5">Lugbe / Airport Rd</p>
              </div>
              <span className="font-serif text-base font-bold text-farm-forest tabular-nums">
                ₦2,500
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Create / Edit Address Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="Abuja delivery address"
        title={editingId ? "Edit saved address" : "Add Abuja address"}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {fieldErrors.form && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
            >
              {fieldErrors.form}
            </div>
          )}

          {/* Label + Quick Presets */}
          <div className="space-y-2">
            <label
              htmlFor="modal-addr-label"
              className="block text-xs font-bold text-farm-forest"
            >
              Address label *
            </label>
            <div className="flex flex-wrap gap-2">
              {LABEL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    const zoneName =
                      ABUJA_ZONES.find((z) => z.id === zoneId)?.name || "";
                    setLabel(zoneName ? `${preset}, ${zoneName}` : preset);
                    clearFieldError("label");
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-semibold text-farm-forest transition-colors"
                >
                  + {preset}
                </button>
              ))}
            </div>
            <input
              id="modal-addr-label"
              type="text"
              value={label}
              aria-invalid={Boolean(fieldErrors.label)}
              aria-describedby={
                fieldErrors.label ? "modal-addr-label-err" : undefined
              }
              onChange={(e) => {
                setLabel(e.target.value);
                clearFieldError("label");
              }}
              placeholder="e.g. Home, Maitama or Parents' Home, Gwarinpa"
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm focus:border-farm-emerald ${
                fieldErrors.label
                  ? "border-farm-terracotta"
                  : "border-farm-border"
              }`}
            />
            {fieldErrors.label && (
              <p
                id="modal-addr-label-err"
                role="alert"
                className="text-xs font-medium text-farm-terracotta"
              >
                {fieldErrors.label}
              </p>
            )}
          </div>

          {/* Abuja Zone Pill Grid */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-farm-forest">
              Abuja delivery zone *
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ABUJA_ZONES.map((z) => {
                const active = zoneId === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setZoneId(z.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-left border transition-all flex items-center justify-between gap-1 ${
                      active
                        ? "bg-farm-mist border-2 border-farm-emerald text-farm-forest font-bold"
                        : "bg-farm-cream border-farm-border text-farm-charcoal hover:border-farm-sage font-medium"
                    }`}
                  >
                    <span className="text-xs truncate">{z.name}</span>
                    <span className="text-[11px] font-bold text-farm-emerald shrink-0 tabular-nums">
                      {formatKoboToNaira(z.deliveryFeeKobo)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-addr-street"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Street address &amp; house / flat number *
            </label>
            <input
              id="modal-addr-street"
              type="text"
              autoComplete="street-address"
              value={streetAddress}
              aria-invalid={Boolean(fieldErrors.streetAddress)}
              aria-describedby={
                fieldErrors.streetAddress ? "modal-addr-street-err" : undefined
              }
              onChange={(e) => {
                setStreetAddress(e.target.value);
                clearFieldError("streetAddress");
              }}
              placeholder="No. 18 Nile Street, Maitama District"
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm focus:border-farm-emerald ${
                fieldErrors.streetAddress
                  ? "border-farm-terracotta"
                  : "border-farm-border"
              }`}
            />
            {fieldErrors.streetAddress && (
              <p
                id="modal-addr-street-err"
                role="alert"
                className="text-xs font-medium text-farm-terracotta mt-1"
              >
                {fieldErrors.streetAddress}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="modal-addr-landmark"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Nearest landmark *
              </label>
              <input
                id="modal-addr-landmark"
                type="text"
                value={landmark}
                aria-invalid={Boolean(fieldErrors.landmark)}
                aria-describedby={
                  fieldErrors.landmark ? "modal-addr-landmark-err" : undefined
                }
                onChange={(e) => {
                  setLandmark(e.target.value);
                  clearFieldError("landmark");
                }}
                placeholder="Opposite H-Medix Pharmacy"
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm focus:border-farm-emerald ${
                  fieldErrors.landmark
                    ? "border-farm-terracotta"
                    : "border-farm-border"
                }`}
              />
              {fieldErrors.landmark && (
                <p
                  id="modal-addr-landmark-err"
                  role="alert"
                  className="text-xs font-medium text-farm-terracotta mt-1"
                >
                  {fieldErrors.landmark}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="modal-addr-gate"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Estate gate code / pass
              </label>
              <input
                id="modal-addr-gate"
                type="text"
                value={gatePassNote}
                onChange={(e) => setGatePassNote(e.target.value)}
                placeholder="Call at security gate for code"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-addr-handling"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Produce handling instructions (optional)
            </label>
            <input
              id="modal-addr-handling"
              type="text"
              value={produceHandlingNote}
              onChange={(e) => setProduceHandlingNote(e.target.value)}
              placeholder="Pack ripe plantains separately from leafy greens"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
            />
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-farm-forest pt-1">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 accent-farm-forest rounded"
            />
            <span>Set as my default Abuja delivery address</span>
          </label>

          <div className="pt-3 border-t border-farm-border flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate hover:text-farm-forest"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-farm-cta text-white text-xs sm:text-sm font-bold"
            >
              {editingId ? "Save changes" : "Save address"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
