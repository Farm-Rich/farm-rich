"use client";

import { useState } from "react";
import { Check, Printer, RotateCcw } from "lucide-react";
import type { CustomerOrder } from "@/lib/catalogData";
import { useAdminStore } from "@/store/useAdminStore";

interface AggregatedPickRow {
  key: string;
  itemName: string;
  source: "Box Component" | "Add-On / Produce Pack";
  quantity: number;
  orderRefs: string[];
}

export function ConsolidatedPickingTable({
  orders,
}: {
  orders: CustomerOrder[];
}) {
  const pickedKeys = useAdminStore((s) => s.pickedKeys);
  const togglePickedKey = useAdminStore((s) => s.togglePickedKey);
  const clearPickedKeys = useAdminStore((s) => s.clearPickedKeys);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const map = new Map<string, AggregatedPickRow>();

  for (const ord of orders) {
    for (const item of ord.items) {
      if (item.type === "box" && item.contents && item.contents.length > 0) {
        for (const contentLine of item.contents) {
          const key = `box-item::${contentLine}`;
          const existing = map.get(key);
          if (existing) {
            existing.quantity += item.quantity;
            if (!existing.orderRefs.includes(ord.orderRef)) {
              existing.orderRefs.push(ord.orderRef);
            }
          } else {
            map.set(key, {
              key,
              itemName: contentLine,
              source: "Box Component",
              quantity: item.quantity,
              orderRefs: [ord.orderRef],
            });
          }
        }
        if (item.addons) {
          for (const addon of item.addons) {
            const key = `addon::${addon.name}`;
            const existing = map.get(key);
            if (existing) {
              existing.quantity += item.quantity;
              if (!existing.orderRefs.includes(ord.orderRef)) {
                existing.orderRefs.push(ord.orderRef);
              }
            } else {
              map.set(key, {
                key,
                itemName: addon.name,
                source: "Add-On / Produce Pack",
                quantity: item.quantity,
                orderRefs: [ord.orderRef],
              });
            }
          }
        }
      } else {
        const key = `item::${item.productNameSnapshot}`;
        const existing = map.get(key);
        if (existing) {
          existing.quantity += item.quantity;
          if (!existing.orderRefs.includes(ord.orderRef)) {
            existing.orderRefs.push(ord.orderRef);
          }
        } else {
          map.set(key, {
            key,
            itemName: item.productNameSnapshot,
            source: "Add-On / Produce Pack",
            quantity: item.quantity,
            orderRefs: [ord.orderRef],
          });
        }
      }
    }
  }

  const rows = Array.from(map.values()).sort((a, b) => b.quantity - a.quantity);
  const pickedCount = rows.filter((r) => pickedKeys.includes(r.key)).length;

  return (
    <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-farm-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-farm-forest">
            Consolidated Market Shopping List
          </h2>
          <p className="text-xs text-farm-slate mt-0.5">
            Aggregated raw quantities across{" "}
            <strong className="text-farm-forest">{orders.length}</strong>{" "}
            confirmed orders ({pickedCount} of {rows.length} sourced).
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          {pickedCount > 0 &&
            (confirmResetOpen ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    clearPickedKeys();
                    setConfirmResetOpen(false);
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-farm-slate hover:text-farm-forest cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border text-xs font-semibold text-farm-slate hover:text-farm-forest cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset ticks</span>
              </button>
            ))}
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-farm-turmeric" aria-hidden="true" />
            <span>Print shopping list</span>
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="p-10 text-center text-sm text-farm-slate">
          No paid orders match the selected delivery window.
        </div>
      ) : (
        <>
          {/* Desktop Table (44x44px Checkbox Hit Target) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-farm-cream/75 border-b border-farm-border text-xs text-farm-slate">
                  <th className="py-3 px-3 font-semibold w-14 text-center">
                    Done
                  </th>
                  <th className="py-3 px-4 font-semibold">Produce / Item</th>
                  <th className="py-3 px-4 font-semibold">Source</th>
                  <th className="py-3 px-4 font-semibold text-right">
                    Total Units
                  </th>
                  <th className="py-3 px-4 font-semibold">Orders Included</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-farm-border">
                {rows.map((row) => {
                  const checked = pickedKeys.includes(row.key);
                  return (
                    <tr
                      key={row.key}
                      className={
                        checked
                          ? "bg-farm-mist/40 text-farm-slate"
                          : "hover:bg-farm-cream/40"
                      }
                    >
                      <td className="py-1.5 px-2 text-center">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          aria-label={`Mark ${row.itemName} as sourced`}
                          onClick={() => togglePickedKey(row.key)}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl hover:bg-farm-mist/70 transition-colors"
                        >
                          <span
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                              checked
                                ? "bg-farm-forest border-farm-forest text-white"
                                : "bg-white border-farm-border"
                            }`}
                          >
                            {checked && (
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>
                        </button>
                      </td>
                      <td
                        className={`py-3 px-4 font-semibold ${
                          checked
                            ? "line-through text-farm-slate"
                            : "text-farm-forest"
                        }`}
                      >
                        {row.itemName}
                      </td>
                      <td className="py-3 px-4 text-xs text-farm-slate">
                        {row.source}
                      </td>
                      <td className="py-3 px-4 text-right font-serif text-base font-bold text-farm-forest tabular-nums">
                        {row.quantity}x
                      </td>
                      <td className="py-3 px-4 text-xs text-farm-slate">
                        {row.orderRefs.map((ref) => `#${ref}`).join(", ")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Market Checklist Cards (Full-Row Tap, Zero Horizontal Scroll) */}
          <div className="md:hidden divide-y divide-farm-border">
            {rows.map((row) => {
              const checked = pickedKeys.includes(row.key);
              return (
                <button
                  key={row.key}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => togglePickedKey(row.key)}
                  className={`w-full min-h-[56px] p-4 text-left flex items-start justify-between gap-3 transition-colors ${
                    checked ? "bg-farm-mist/40" : "hover:bg-farm-cream/50"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        checked
                          ? "bg-farm-forest border-farm-forest text-white"
                          : "bg-white border-farm-border"
                      }`}
                    >
                      {checked && (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold leading-snug ${
                          checked
                            ? "line-through text-farm-slate"
                            : "text-farm-forest"
                        }`}
                      >
                        {row.itemName}
                      </p>
                      <p className="text-xs text-farm-slate mt-0.5">
                        {row.source} ({row.orderRefs.map((r) => `#${r}`).join(", ")})
                      </p>
                    </div>
                  </div>
                  <span className="font-serif text-lg font-bold text-farm-forest tabular-nums shrink-0">
                    {row.quantity}x
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
