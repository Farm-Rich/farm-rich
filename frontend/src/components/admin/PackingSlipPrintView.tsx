"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Gift,
  KeyRound,
  MapPin,
  Pencil,
  Printer,
  ShieldCheck,
} from "lucide-react";
import type { CustomerOrder } from "@/lib/catalogData";
import { useAdminStore } from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

type SlipOrderItem = CustomerOrder["items"][number];

function getPackableLineKeysForItem(item: SlipOrderItem): string[] {
  const keys: string[] = [];
  if (item.contents && item.contents.length > 0) {
    item.contents.forEach((_, idx) => {
      keys.push(`box:${item.id}:content:${idx}`);
    });
  } else {
    keys.push(`item:${item.id}`);
  }
  if (item.addons && item.addons.length > 0) {
    item.addons.forEach((_, idx) => {
      keys.push(`box:${item.id}:addon:${idx}`);
    });
  }
  return keys;
}

function getAllPackableKeysForOrder(ord: CustomerOrder): string[] {
  return ord.items.flatMap(getPackableLineKeysForItem);
}

export function PackingSlipPrintView({ orders }: { orders: CustomerOrder[] }) {
  const opsOrders = useAdminStore((s) => s.opsOrders);
  const packedSlipItems = useAdminStore((s) => s.packedSlipItems);
  const setSlipPackedItems = useAdminStore((s) => s.setSlipPackedItems);
  const updateOpsStatus = useAdminStore((s) => s.updateFulfilmentStatus);
  const updateCustomerStatus = useAuthStore(
    (s) => s.adminUpdateFulfilmentStatus
  );
  const showToast = useCartStore((s) => s.showToast);

  const [selectedOrderId, setSelectedOrderId] = useState<string>("ALL");
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [draftCheckedKeys, setDraftCheckedKeys] = useState<string[]>([]);

  const opsOrderIds = new Set(opsOrders.map((o) => o.id));

  const visibleOrders =
    selectedOrderId === "ALL"
      ? orders
      : orders.filter((o) => o.id === selectedOrderId);

  function getSavedPackedKeys(ord: CustomerOrder, allKeys: string[]): string[] {
    const saved = packedSlipItems[ord.id];
    if (saved !== undefined) return saved;
    const status = ord.fulfilmentInstances[0]?.status;
    if (
      status === "PACKED" ||
      status === "OUT_FOR_DELIVERY" ||
      status === "DELIVERED"
    ) {
      return allKeys;
    }
    return [];
  }

  function startEditingSlip(ord: CustomerOrder, currentKeys: string[]) {
    setEditingOrderId(ord.id);
    setDraftCheckedKeys(currentKeys);
  }

  function toggleDraftKey(key: string) {
    setDraftCheckedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function handleSaveSlip(
    ord: CustomerOrder,
    allKeys: string[],
    markOrderPacked: boolean
  ) {
    setSlipPackedItems(ord.id, draftCheckedKeys);
    const w1 = ord.fulfilmentInstances[0];
    if (markOrderPacked && w1) {
      if (opsOrderIds.has(ord.id)) {
        updateOpsStatus(ord.id, w1.id, "PACKED");
      } else {
        updateCustomerStatus(ord.id, w1.id, "PACKED");
      }
      showToast(`Slip #${ord.orderRef} saved and order marked as Packed.`);
    } else {
      showToast(
        `Saved packing progress for #${ord.orderRef} (${draftCheckedKeys.length}/${allKeys.length} items).`
      );
    }
    setEditingOrderId(null);
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-farm-slate">
          Click Edit on any slip to tick off items as they go into the crate and
          mark the order as Packed for Abuja dispatch.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {orders.length > 1 && (
            <select
              aria-label="Filter packing slips by order"
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald"
            >
              <option value="ALL">All slips ({orders.length})</option>
              {orders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  Only #{ord.orderRef} ({ord.zoneName})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-farm-forest text-white text-xs font-bold shrink-0"
          >
            <Printer
              className="w-4 h-4 text-farm-turmeric"
              aria-hidden="true"
            />
            <span>
              {visibleOrders.length === 1
                ? `Print slip #${visibleOrders[0].orderRef}`
                : `Print all ${visibleOrders.length} packing slips`}
            </span>
          </button>
        </div>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-10 text-center text-sm text-farm-slate">
          No packing slips to print for the selected filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 print:grid-cols-1">
          {visibleOrders.map((ord) => {
            const w1 = ord.fulfilmentInstances[0];
            const isCallApprove =
              ord.substitutionPreference === "CALL_APPROVE";
            const allKeys = getAllPackableKeysForOrder(ord);
            const savedKeys = getSavedPackedKeys(ord, allKeys);
            const isEditing = editingOrderId === ord.id;
            const activeKeys = isEditing ? draftCheckedKeys : savedKeys;
            const packedCount = allKeys.filter((k) =>
              activeKeys.includes(k)
            ).length;
            const allChecked =
              allKeys.length > 0 && packedCount === allKeys.length;
            const isAlreadyPackedOrLater =
              w1?.status === "PACKED" ||
              w1?.status === "OUT_FOR_DELIVERY" ||
              w1?.status === "DELIVERED";

            return (
              <article
                key={ord.id}
                className={`rounded-2xl bg-white border p-5 sm:p-6 space-y-4 break-inside-avoid print:border-farm-charcoal transition-colors ${
                  isEditing
                    ? "border-farm-emerald ring-2 ring-farm-emerald/15"
                    : "border-farm-border"
                }`}
              >
                {/* Slip Header */}
                <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-dashed border-farm-border">
                  <div>
                    <p className="text-xs font-semibold text-farm-emerald">
                      Farm Rich Food Mart, Abuja
                    </p>
                    <h2 className="font-serif text-xl font-bold text-farm-forest tabular-nums">
                      Packing Slip #{ord.orderRef}
                    </h2>
                    <p className="text-xs text-farm-slate mt-0.5">
                      {w1?.scheduledDateLabel || "Active Cycle"} ({ord.slotLabel}
                      )
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="px-3 py-1 rounded-full bg-farm-forest text-white text-xs font-bold">
                      {ord.zoneName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                        isAlreadyPackedOrLater || allChecked
                          ? "bg-farm-mist text-farm-emerald"
                          : packedCount > 0
                            ? "bg-farm-turmeric/20 text-farm-deep"
                            : "bg-farm-cream text-farm-slate border border-farm-border"
                      }`}
                    >
                      {(isAlreadyPackedOrLater || allChecked) && (
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>
                        {w1?.status === "OUT_FOR_DELIVERY"
                          ? "Out for delivery"
                          : w1?.status === "DELIVERED"
                            ? "Delivered"
                            : w1?.status === "PACKED"
                              ? `Packed (${packedCount}/${allKeys.length})`
                              : `${packedCount}/${allKeys.length} packed`}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Substitution Consent Banner (Never Silent Swaps) */}
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                    isCallApprove
                      ? "bg-farm-mist border-farm-emerald/40 text-farm-forest"
                      : "bg-farm-terracottaTint border-farm-terracotta/35 text-farm-terracotta"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <ShieldCheck
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Substitution Rule:{" "}
                      {isCallApprove
                        ? "Call Customer Before Swapping"
                        : "Do Not Swap (Auto-Refund Missing Item)"}
                    </span>
                  </span>
                </div>

                {/* Recipient & Estate Gate Details */}
                <div className="space-y-1.5 text-xs text-farm-charcoal">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-farm-forest">
                      {ord.isGift && ord.recipientName
                        ? ord.recipientName
                        : ord.buyerName}
                    </p>
                    {ord.isGift && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-farm-turmeric/25 text-farm-deep font-bold text-[11px]">
                        <Gift className="w-3 h-3" aria-hidden="true" />
                        <span>Gift Box</span>
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-farm-forest">
                    Phone:{" "}
                    {ord.isGift && ord.recipientPhone
                      ? ord.recipientPhone
                      : ord.buyerPhone}
                  </p>
                  <p className="flex items-start gap-1.5">
                    <MapPin
                      className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      {ord.streetAddress} (Landmark: {ord.landmark})
                    </span>
                  </p>
                  {ord.gatePassNote && (
                    <p className="flex items-start gap-1.5 text-farm-forest">
                      <KeyRound
                        className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>Gate Pass:</strong> {ord.gatePassNote}
                      </span>
                    </p>
                  )}
                  {ord.produceHandlingNote && (
                    <p className="text-farm-slate">
                      <strong className="text-farm-forest">Handling:</strong>{" "}
                      {ord.produceHandlingNote}
                    </p>
                  )}
                </div>

                {/* Gift Message Box */}
                {ord.giftNote && (
                  <div className="p-3 rounded-xl bg-farm-turmeric/15 border border-farm-turmeric/40 text-xs text-farm-forest">
                    <strong className="block mb-0.5">
                      Printed Gift Card (from {ord.buyerName}):
                    </strong>
                    <span>&ldquo;{ord.giftNote}&rdquo;</span>
                  </div>
                )}

                {/* Itemized Packing Checklist */}
                <div className="pt-3 border-t border-farm-border space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-farm-forest">
                      Items to Pack ({packedCount}/{allKeys.length})
                    </p>

                    <div className="no-print flex items-center gap-1.5">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setDraftCheckedKeys(allKeys)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-farm-mist text-farm-emerald font-bold text-[11px] hover:bg-farm-emerald hover:text-white transition-colors"
                          >
                            Select all
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraftCheckedKeys([])}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-farm-cream text-farm-slate font-semibold text-[11px] hover:text-farm-forest transition-colors"
                          >
                            Clear
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEditingSlip(ord, savedKeys)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                        >
                          <Pencil
                            className="w-3.5 h-3.5 text-farm-emerald"
                            aria-hidden="true"
                          />
                          <span>Edit Packing</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {ord.items.map((item) => {
                      const hasSubContents = Boolean(
                        item.contents && item.contents.length > 0
                      );
                      const itemKey = `item:${item.id}`;
                      const itemSubKeys = getPackableLineKeysForItem(item);
                      const boxAllChecked =
                        itemSubKeys.length > 0 &&
                        itemSubKeys.every((k) => activeKeys.includes(k));
                      const standaloneChecked = activeKeys.includes(itemKey);

                      return (
                        <div key={item.id} className="space-y-1.5">
                          {hasSubContents ? (
                            <div className="font-bold text-farm-charcoal flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border shrink-0 mt-0.5 ${
                                  boxAllChecked
                                    ? "bg-farm-emerald border-farm-emerald text-white"
                                    : "border-farm-forest bg-white"
                                }`}
                              >
                                {boxAllChecked && (
                                  <Check className="w-3 h-3 stroke-[3]" />
                                )}
                              </span>
                              <span
                                className={
                                  boxAllChecked
                                    ? "line-through text-farm-slate"
                                    : ""
                                }
                              >
                                {item.quantity}x {item.productNameSnapshot}
                              </span>
                            </div>
                          ) : isEditing ? (
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={standaloneChecked}
                              onClick={() => toggleDraftKey(itemKey)}
                              className={`w-full min-h-[40px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                                standaloneChecked
                                  ? "bg-farm-mist/60 border-farm-emerald/40 text-farm-slate"
                                  : "bg-farm-cream/50 border-farm-border hover:border-farm-emerald text-farm-charcoal"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border shrink-0 ${
                                  standaloneChecked
                                    ? "bg-farm-emerald border-farm-emerald text-white"
                                    : "border-farm-forest bg-white"
                                }`}
                              >
                                {standaloneChecked && (
                                  <Check className="w-3 h-3 stroke-[3]" />
                                )}
                              </span>
                              <span
                                className={`font-bold ${
                                  standaloneChecked ? "line-through" : ""
                                }`}
                              >
                                {item.quantity}x {item.productNameSnapshot}
                              </span>
                            </button>
                          ) : (
                            <p className="font-bold text-farm-charcoal flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border shrink-0 mt-0.5 ${
                                  standaloneChecked
                                    ? "bg-farm-emerald border-farm-emerald text-white"
                                    : "border-farm-forest bg-white"
                                }`}
                              >
                                {standaloneChecked && (
                                  <Check className="w-3 h-3 stroke-[3]" />
                                )}
                              </span>
                              <span
                                className={
                                  standaloneChecked
                                    ? "line-through text-farm-slate"
                                    : ""
                                }
                              >
                                {item.quantity}x {item.productNameSnapshot}
                              </span>
                            </p>
                          )}

                          {item.contents && (
                            <ul className="pl-5 space-y-1.5 text-farm-slate">
                              {item.contents.map((line, idx) => {
                                const lineKey = `box:${item.id}:content:${idx}`;
                                const checked = activeKeys.includes(lineKey);
                                return (
                                  <li key={lineKey}>
                                    {isEditing ? (
                                      <button
                                        type="button"
                                        role="checkbox"
                                        aria-checked={checked}
                                        onClick={() => toggleDraftKey(lineKey)}
                                        className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border text-left flex items-center gap-2.5 transition-colors ${
                                          checked
                                            ? "bg-farm-mist/60 border-farm-emerald/40 text-farm-slate"
                                            : "bg-farm-cream/50 border-farm-border hover:border-farm-emerald text-farm-charcoal"
                                        }`}
                                      >
                                        <span
                                          aria-hidden="true"
                                          className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border shrink-0 ${
                                            checked
                                              ? "bg-farm-emerald border-farm-emerald text-white"
                                              : "border-farm-slate bg-white"
                                          }`}
                                        >
                                          {checked && (
                                            <Check className="w-3 h-3 stroke-[3]" />
                                          )}
                                        </span>
                                        <span
                                          className={
                                            checked ? "line-through" : ""
                                          }
                                        >
                                          {line}
                                        </span>
                                      </button>
                                    ) : (
                                      <div className="flex items-start gap-2">
                                        <span
                                          aria-hidden="true"
                                          className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border shrink-0 mt-0.5 ${
                                            checked
                                              ? "bg-farm-emerald border-farm-emerald text-white"
                                              : "border-farm-slate bg-white"
                                          }`}
                                        >
                                          {checked && (
                                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                                          )}
                                        </span>
                                        <span
                                          className={
                                            checked ? "line-through" : ""
                                          }
                                        >
                                          {line}
                                        </span>
                                      </div>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}

                          {item.addons && item.addons.length > 0 && (
                            <ul className="pl-5 space-y-1.5 text-farm-emerald font-medium">
                              {item.addons.map((a, idx) => {
                                const addonKey = `box:${item.id}:addon:${idx}`;
                                const checked = activeKeys.includes(addonKey);
                                return (
                                  <li key={addonKey}>
                                    {isEditing ? (
                                      <button
                                        type="button"
                                        role="checkbox"
                                        aria-checked={checked}
                                        onClick={() => toggleDraftKey(addonKey)}
                                        className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border text-left flex items-center gap-2.5 transition-colors ${
                                          checked
                                            ? "bg-farm-mist/60 border-farm-emerald/40 text-farm-slate"
                                            : "bg-farm-mist/25 border-farm-emerald/35 hover:border-farm-emerald text-farm-emerald"
                                        }`}
                                      >
                                        <span
                                          aria-hidden="true"
                                          className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border shrink-0 ${
                                            checked
                                              ? "bg-farm-emerald border-farm-emerald text-white"
                                              : "border-farm-emerald bg-white"
                                          }`}
                                        >
                                          {checked && (
                                            <Check className="w-3 h-3 stroke-[3]" />
                                          )}
                                        </span>
                                        <span
                                          className={
                                            checked ? "line-through" : ""
                                          }
                                        >
                                          Add-on: {a.name}
                                        </span>
                                      </button>
                                    ) : (
                                      <div className="flex items-start gap-2">
                                        <span
                                          aria-hidden="true"
                                          className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border shrink-0 mt-0.5 ${
                                            checked
                                              ? "bg-farm-emerald border-farm-emerald text-white"
                                              : "border-farm-emerald bg-white"
                                          }`}
                                        >
                                          {checked && (
                                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                                          )}
                                        </span>
                                        <span
                                          className={
                                            checked ? "line-through" : ""
                                          }
                                        >
                                          Add-on: {a.name}
                                        </span>
                                      </div>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Confirmation Bar when Editing Packing */}
                  {isEditing && (
                    <div className="no-print pt-3 border-t border-farm-border flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingOrderId(null)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-farm-slate hover:text-farm-forest"
                      >
                        Cancel
                      </button>

                      {allChecked && !isAlreadyPackedOrLater ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveSlip(ord, allKeys, false)}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-xs font-bold text-farm-forest hover:border-farm-emerald transition-colors"
                          >
                            Save Only
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveSlip(ord, allKeys, true)}
                            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold hover:bg-farm-emerald transition-colors"
                          >
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-farm-turmeric"
                              aria-hidden="true"
                            />
                            <span>Save &amp; Mark Order Packed</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSaveSlip(ord, allKeys, false)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold hover:bg-farm-emerald transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Confirm Packing</span>
                        </button>
                      )}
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
