"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  ABUJA_ZONES,
  DELIVERY_SLOTS,
  type CustomerOrder,
  type SavedAddress,
} from "@/lib/catalogData";
import type {
  FulfilmentStatus,
  SubstitutionPreference,
} from "@/lib/validators";
import { isBeforeCutoffWAT } from "@/lib/format";

export interface CustomerEmailPreferences {
  cutoffReminder: boolean;
  dispatchUpdates: boolean;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  initials: string;
  role: "CUSTOMER";
  defaultSubstitutionPreference: SubstitutionPreference;
  emailPreferences?: CustomerEmailPreferences;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface AuthStoreState {
  user: CustomerProfile | null;
  isSignedIn: boolean;
  savedAddresses: SavedAddress[];
  orders: CustomerOrder[];

  signIn: (profile: {
    id?: string;
    fullName: string;
    email: string;
    phone?: string;
  }) => void;
  signOut: () => void;
  updateProfile: (patch: {
    fullName?: string;
    phone?: string;
    defaultSubstitutionPreference?: SubstitutionPreference;
    emailPreferences?: CustomerEmailPreferences;
  }) => void;
  addOrder: (order: CustomerOrder) => void;
  adminUpdateFulfilmentStatus: (
    orderId: string,
    instanceId: string,
    status: FulfilmentStatus
  ) => void;
  adminAssignRiderToInstance: (
    orderId: string,
    instanceId: string,
    riderName: string
  ) => void;
  adminAssignRiderToZoneBatch: (zoneName: string, riderName: string) => number;
  adminDispatchZoneBatchOut: (zoneName: string) => number;
  updateFulfilmentBeforeCutoff: (
    orderId: string,
    instanceId: string,
    patch: { slotId?: string; streetAddress?: string; zoneId?: string }
  ) => { ok: boolean; reason?: string };
  togglePauseFulfilmentBeforeCutoff: (
    orderId: string,
    instanceId: string
  ) => { ok: boolean; nextStatus?: "SCHEDULED" | "PAUSED"; reason?: string };
  addSavedAddress: (
    address: Omit<SavedAddress, "id" | "fullName" | "phone" | "email">
  ) => void;
  updateSavedAddress: (
    addressId: string,
    patch: Omit<SavedAddress, "id" | "fullName" | "phone" | "email">
  ) => void;
  removeSavedAddress: (addressId: string) => void;
  setDefaultAddress: (addressId: string) => void;
}

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set, get) => ({
      user: null,
      isSignedIn: false,
      savedAddresses: [],
      orders: [],

      signIn: (profile) => {
        const cleanName = profile.fullName.trim();
        const existingUser = get().user;
        const nextUser: CustomerProfile = {
          id: profile.id || `usr-${Date.now()}`,
          fullName: cleanName,
          email: profile.email.trim(),
          phone: profile.phone?.trim() || "",
          initials: computeInitials(cleanName),
          role: "CUSTOMER",
          defaultSubstitutionPreference:
            existingUser?.defaultSubstitutionPreference || "CALL_APPROVE",
          emailPreferences: existingUser?.emailPreferences || {
            cutoffReminder: true,
            dispatchUpdates: true,
          },
        };
        set({ user: nextUser, isSignedIn: true });
      },

      signOut: () => set({ user: null, isSignedIn: false }),

      updateProfile: (patch) => {
        const current = get().user;
        if (!current) return;
        const nextName = patch.fullName?.trim() || current.fullName;
        const nextPhone =
          patch.phone !== undefined ? patch.phone.trim() : current.phone;
        const nextSub =
          patch.defaultSubstitutionPreference ||
          current.defaultSubstitutionPreference ||
          "CALL_APPROVE";

        const nextEmailPrefs: CustomerEmailPreferences = {
          cutoffReminder:
            patch.emailPreferences?.cutoffReminder ??
            current.emailPreferences?.cutoffReminder ??
            true,
          dispatchUpdates:
            patch.emailPreferences?.dispatchUpdates ??
            current.emailPreferences?.dispatchUpdates ??
            true,
        };

        set({
          user: {
            ...current,
            fullName: nextName,
            phone: nextPhone,
            initials: computeInitials(nextName),
            defaultSubstitutionPreference: nextSub,
            emailPreferences: nextEmailPrefs,
          },
        });
      },

      addOrder: (order) => set({ orders: [order, ...get().orders] }),

      adminUpdateFulfilmentStatus: (orderId, instanceId, status) =>
        set((state) => ({
          orders: state.orders.map((ord) =>
            ord.id !== orderId
              ? ord
              : {
                  ...ord,
                  fulfilmentInstances: ord.fulfilmentInstances.map((inst) =>
                    inst.id !== instanceId ? inst : { ...inst, status }
                  ),
                }
          ),
        })),

      adminAssignRiderToInstance: (orderId, instanceId, riderName) =>
        set((state) => ({
          orders: state.orders.map((ord) =>
            ord.id !== orderId
              ? ord
              : {
                  ...ord,
                  fulfilmentInstances: ord.fulfilmentInstances.map((inst) =>
                    inst.id !== instanceId ? inst : { ...inst, riderName }
                  ),
                }
          ),
        })),

      adminAssignRiderToZoneBatch: (zoneName, riderName) => {
        let updated = 0;
        set((state) => ({
          orders: state.orders.map((ord) => ({
            ...ord,
            fulfilmentInstances: ord.fulfilmentInstances.map((inst) => {
              const isEligible =
                inst.zoneName === zoneName &&
                (inst.status === "PACKED" ||
                  inst.status === "LOCKED_FOR_PROCUREMENT" ||
                  inst.status === "SCHEDULED") &&
                inst.weekNumber === 1;
              if (!isEligible) return inst;
              updated += 1;
              return { ...inst, riderName };
            }),
          })),
        }));
        return updated;
      },

      adminDispatchZoneBatchOut: (zoneName) => {
        let updated = 0;
        set((state) => ({
          orders: state.orders.map((ord) => ({
            ...ord,
            fulfilmentInstances: ord.fulfilmentInstances.map((inst) => {
              const isEligible =
                inst.zoneName === zoneName &&
                inst.weekNumber === 1 &&
                Boolean(inst.riderName) &&
                (inst.status === "PACKED" ||
                  inst.status === "LOCKED_FOR_PROCUREMENT" ||
                  inst.status === "SCHEDULED");
              if (!isEligible) return inst;
              updated += 1;
              return { ...inst, status: "OUT_FOR_DELIVERY" };
            }),
          })),
        }));
        return updated;
      },

      updateFulfilmentBeforeCutoff: (orderId, instanceId, patch) => {
        const orders = get().orders;
        const targetOrder = orders.find((o) => o.id === orderId);
        if (!targetOrder) {
          return { ok: false, reason: "Order not found." };
        }
        const targetInst = targetOrder.fulfilmentInstances.find(
          (i) => i.id === instanceId
        );
        if (!targetInst) {
          return { ok: false, reason: "Delivery instance not found." };
        }
        if (
          (targetInst.status !== "SCHEDULED" &&
            targetInst.status !== "PAUSED") ||
          !isBeforeCutoffWAT(targetInst.cutoffTimestamp)
        ) {
          return {
            ok: false,
            reason:
              "Thursday 6:00 PM WAT cut-off has passed. This delivery is locked for procurement.",
          };
        }

        const slotMeta = patch.slotId
          ? DELIVERY_SLOTS.find((s) => s.id === patch.slotId)
          : undefined;
        if (slotMeta && slotMeta.status === "full") {
          return {
            ok: false,
            reason: "Selected Abuja delivery window is currently full.",
          };
        }

        const zoneMeta = patch.zoneId
          ? ABUJA_ZONES.find((z) => z.id === patch.zoneId)
          : undefined;

        const nextOrders = orders.map((order) => {
          if (order.id !== orderId) return order;
          return {
            ...order,
            fulfilmentInstances: order.fulfilmentInstances.map((inst) => {
              if (inst.id !== instanceId) return inst;
              return {
                ...inst,
                slotId: slotMeta ? slotMeta.id : inst.slotId,
                slotLabel: slotMeta ? slotMeta.timeWindow : inst.slotLabel,
                zoneName: zoneMeta ? zoneMeta.name : inst.zoneName,
                streetAddress: patch.streetAddress
                  ? patch.streetAddress
                  : inst.streetAddress,
              };
            }),
          };
        });

        set({ orders: nextOrders });
        return { ok: true };
      },

      togglePauseFulfilmentBeforeCutoff: (orderId, instanceId) => {
        const orders = get().orders;
        const targetOrder = orders.find((o) => o.id === orderId);
        if (!targetOrder) {
          return { ok: false, reason: "Order not found." };
        }
        const targetInst = targetOrder.fulfilmentInstances.find(
          (i) => i.id === instanceId
        );
        if (!targetInst) {
          return { ok: false, reason: "Delivery instance not found." };
        }
        if (
          (targetInst.status !== "SCHEDULED" &&
            targetInst.status !== "PAUSED") ||
          !isBeforeCutoffWAT(targetInst.cutoffTimestamp)
        ) {
          return {
            ok: false,
            reason:
              "Thursday 6:00 PM WAT cut-off has passed. This delivery cannot be paused.",
          };
        }

        const nextStatus: "SCHEDULED" | "PAUSED" =
          targetInst.status === "PAUSED" ? "SCHEDULED" : "PAUSED";

        const nextOrders = orders.map((order) => {
          if (order.id !== orderId) return order;
          return {
            ...order,
            fulfilmentInstances: order.fulfilmentInstances.map((inst) =>
              inst.id === instanceId ? { ...inst, status: nextStatus } : inst
            ),
          };
        });

        set({ orders: nextOrders });
        return { ok: true, nextStatus };
      },

      addSavedAddress: (address) => {
        const user = get().user;
        if (!user) return;
        const current = get().savedAddresses;
        const nextId = `addr-${Date.now()}`;
        const makeDefault = address.isDefault || current.length === 0;

        const updatedExisting = makeDefault
          ? current.map((a) => ({ ...a, isDefault: false }))
          : current;

        const nextAddress: SavedAddress = {
          id: nextId,
          label: address.label,
          fullName: user.fullName,
          phone: user.phone,
          email: user.email,
          zoneId: address.zoneId,
          streetAddress: address.streetAddress,
          landmark: address.landmark,
          gatePassNote: address.gatePassNote,
          produceHandlingNote: address.produceHandlingNote,
          isDefault: makeDefault,
        };

        set({ savedAddresses: [...updatedExisting, nextAddress] });
      },

      updateSavedAddress: (addressId, patch) => {
        const current = get().savedAddresses;
        const makeDefault = patch.isDefault;
        const nextAddresses = current.map((addr) => {
          if (addr.id === addressId) {
            return {
              ...addr,
              label: patch.label,
              zoneId: patch.zoneId,
              streetAddress: patch.streetAddress,
              landmark: patch.landmark,
              gatePassNote: patch.gatePassNote,
              produceHandlingNote: patch.produceHandlingNote,
              isDefault: makeDefault || addr.isDefault,
            };
          }
          return makeDefault ? { ...addr, isDefault: false } : addr;
        });
        set({ savedAddresses: nextAddresses });
      },

      removeSavedAddress: (addressId) => {
        set({
          savedAddresses: get().savedAddresses.filter((a) => a.id !== addressId),
        });
      },

      setDefaultAddress: (addressId) => {
        set({
          savedAddresses: get().savedAddresses.map((a) => ({
            ...a,
            isDefault: a.id === addressId,
          })),
        });
      },
    }),
    {
      name: "farm-rich-customer-session-v2",
    }
  )
);
