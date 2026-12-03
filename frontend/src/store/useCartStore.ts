"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AddonFrequency, PlanType } from "@/lib/validators";
import { ABUJA_ZONES, CURATED_BOXES, INDIVIDUAL_ITEMS } from "@/lib/catalogData";

export interface CartAddon {
  id: string;
  name: string;
  unitPriceKobo: number;
}

export interface CartBoxEntry {
  uid: string;
  type: "box";
  refId: string;
  code: string;
  name: string;
  weeklyPriceKobo: number;
  monthlyPriceKobo: number;
  addons: CartAddon[];
  addonFrequency: AddonFrequency;
  qty: number;
}

export interface CartItemEntry {
  uid: string;
  type: "item";
  refId: string;
  name: string;
  unitLabel: string;
  basePriceKobo: number;
  addonFrequency: AddonFrequency;
  qty: number;
}

export type CartEntry = CartBoxEntry | CartItemEntry;

/**
 * Computes exact integer Kobo line total for a cart entry.
 */
export function computeEntryTotalKobo(
  entry: CartEntry,
  planType: PlanType
): number {
  const isMonthly = planType === "FOUR_WEEK_MONTHLY";
  if (entry.type === "box") {
    const baseKobo = isMonthly ? entry.monthlyPriceKobo : entry.weeklyPriceKobo;
    const mult = isMonthly && entry.addonFrequency === "ALL_FOUR_WEEKS" ? 4 : 1;
    const addonsSumKobo = entry.addons.reduce(
      (sum, addon) => sum + addon.unitPriceKobo * mult,
      0
    );
    return (baseKobo + addonsSumKobo) * entry.qty;
  }

  const mult = isMonthly && entry.addonFrequency === "ALL_FOUR_WEEKS" ? 4 : 1;
  return entry.basePriceKobo * mult * entry.qty;
}

export interface CartTotalsKobo {
  subtotalKobo: number;
  deliveryFeeKobo: number;
  monthlySavingsKobo: number;
  grandTotalKobo: number;
  weeksCount: number;
  totalQuantity: number;
}

export function computeCartTotalsKobo(
  items: CartEntry[],
  planType: PlanType,
  zoneId: string
): CartTotalsKobo {
  const isMonthly = planType === "FOUR_WEEK_MONTHLY";
  const weeksCount = isMonthly ? 4 : 1;
  const activeZone =
    ABUJA_ZONES.find((z) => z.id === zoneId) || ABUJA_ZONES[0];

  let subtotalKobo = 0;
  let monthlySavingsKobo = 0;
  let totalQuantity = 0;

  for (const entry of items) {
    subtotalKobo += computeEntryTotalKobo(entry, planType);
    totalQuantity += entry.qty;

    if (isMonthly && entry.type === "box") {
      const unbundledKobo = entry.weeklyPriceKobo * 4;
      monthlySavingsKobo += (unbundledKobo - entry.monthlyPriceKobo) * entry.qty;
    }
  }

  const deliveryFeeKobo =
    items.length > 0 ? activeZone.deliveryFeeKobo * weeksCount : 0;

  return {
    subtotalKobo,
    deliveryFeeKobo,
    monthlySavingsKobo,
    grandTotalKobo: subtotalKobo + deliveryFeeKobo,
    weeksCount,
    totalQuantity,
  };
}

interface CartStoreState {
  planType: PlanType;
  selectedSlotId: string;
  selectedZoneId: string;
  items: CartEntry[];
  isDrawerOpen: boolean;
  toastMessage: string | null;

  setPlanType: (plan: PlanType) => void;
  setSelectedSlotId: (slotId: string) => void;
  setSelectedZoneId: (zoneId: string) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;

  quickAddBox: (boxId: string) => void;
  addCustomizedBox: (
    boxId: string,
    addons: CartAddon[],
    addonFrequency: AddonFrequency
  ) => void;
  addIndividualItem: (itemId: string, frequency: AddonFrequency) => void;
  updateItemQty: (uid: string, delta: number) => void;
  updateItemFrequency: (uid: string, frequency: AddonFrequency) => void;
  removeItem: (uid: string) => void;
  clearCart: () => void;
}

const DEFAULT_CART: CartEntry[] = [];

export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      planType: "FOUR_WEEK_MONTHLY",
      selectedSlotId: "slot-sat-am",
      selectedZoneId: "maitama",
      items: DEFAULT_CART,
      isDrawerOpen: false,
      toastMessage: null,

      setPlanType: (planType) => set({ planType }),

      setSelectedSlotId: (selectedSlotId) => set({ selectedSlotId }),

      setSelectedZoneId: (selectedZoneId) => set({ selectedZoneId }),

      openDrawer: () => set({ isDrawerOpen: true }),

      closeDrawer: () => set({ isDrawerOpen: false }),

      showToast: (message) => set({ toastMessage: message }),

      clearToast: () => set({ toastMessage: null }),

      quickAddBox: (boxId) => {
        const box = CURATED_BOXES.find((b) => b.id === boxId);
        if (!box) return;

        const current = get().items;
        const existingIndex = current.findIndex(
          (e) =>
            e.type === "box" && e.refId === box.id && e.addons.length === 0
        );

        let nextItems: CartEntry[];
        if (existingIndex >= 0) {
          nextItems = current.map((entry, idx) =>
            idx === existingIndex ? { ...entry, qty: entry.qty + 1 } : entry
          );
        } else {
          nextItems = [
            ...current,
            {
              uid: `box-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              type: "box",
              refId: box.id,
              code: box.code,
              name: box.name,
              weeklyPriceKobo: box.weeklyPriceKobo,
              monthlyPriceKobo: box.monthlyPriceKobo,
              addons: [],
              addonFrequency: "ONCE",
              qty: 1,
            },
          ];
        }

        set({
          items: nextItems,
          isDrawerOpen: true,
          toastMessage: `${box.name} added to your Harvest Basket.`,
        });
      },

      addCustomizedBox: (boxId, addons, addonFrequency) => {
        const box = CURATED_BOXES.find((b) => b.id === boxId);
        if (!box) return;

        const effectiveFreq: AddonFrequency =
          get().planType === "FOUR_WEEK_MONTHLY" ? addonFrequency : "ONCE";

        const nextEntry: CartBoxEntry = {
          uid: `box-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: "box",
          refId: box.id,
          code: box.code,
          name: box.name,
          weeklyPriceKobo: box.weeklyPriceKobo,
          monthlyPriceKobo: box.monthlyPriceKobo,
          addons,
          addonFrequency: effectiveFreq,
          qty: 1,
        };

        set({
          items: [...get().items, nextEntry],
          isDrawerOpen: true,
          toastMessage: `${box.name} added to your Harvest Basket.`,
        });
      },

      addIndividualItem: (itemId, frequency) => {
        const item = INDIVIDUAL_ITEMS.find((i) => i.id === itemId);
        if (!item || item.stockStatus === "OUT_OF_STOCK") return;

        const effectiveFreq: AddonFrequency =
          get().planType === "FOUR_WEEK_MONTHLY" ? frequency : "ONCE";

        const current = get().items;
        const existingIndex = current.findIndex(
          (e) =>
            e.type === "item" &&
            e.refId === item.id &&
            e.addonFrequency === effectiveFreq
        );

        let nextItems: CartEntry[];
        if (existingIndex >= 0) {
          nextItems = current.map((entry, idx) =>
            idx === existingIndex ? { ...entry, qty: entry.qty + 1 } : entry
          );
        } else {
          nextItems = [
            ...current,
            {
              uid: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              type: "item",
              refId: item.id,
              name: item.name,
              unitLabel: item.unitLabel,
              basePriceKobo: item.priceKobo,
              addonFrequency: effectiveFreq,
              qty: 1,
            },
          ];
        }

        set({
          items: nextItems,
          toastMessage: `Added ${item.name} to your Harvest Basket.`,
        });
      },

      updateItemQty: (uid, delta) => {
        const nextItems = get()
          .items.map((entry) =>
            entry.uid === uid ? { ...entry, qty: entry.qty + delta } : entry
          )
          .filter((entry) => entry.qty > 0);
        set({ items: nextItems });
      },

      updateItemFrequency: (uid, frequency) => {
        const nextItems = get().items.map((entry) =>
          entry.uid === uid ? { ...entry, addonFrequency: frequency } : entry
        );
        set({ items: nextItems });
      },

      removeItem: (uid) => {
        set({ items: get().items.filter((entry) => entry.uid !== uid) });
      },

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "farm-rich-harvest-basket-v2",
      partialize: (state) => ({
        planType: state.planType,
        selectedSlotId: state.selectedSlotId,
        selectedZoneId: state.selectedZoneId,
        items: state.items,
      }),
    }
  )
);
