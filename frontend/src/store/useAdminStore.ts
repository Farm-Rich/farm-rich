"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  ABUJA_ZONES,
  CURATED_BOXES,
  DELIVERY_SLOTS,
  INDIVIDUAL_ITEMS,
  type CuratedBox,
  type CustomerOrder,
  type DeliverySlot,
  type DeliveryZone,
  type IndividualProduceItem,
} from "@/lib/catalogData";
import type { FulfilmentStatus, StockStatus } from "@/lib/validators";
import { getUpcomingCycleDates } from "@/lib/format";

export type StaffRole =
  | "SUPER_ADMIN"
  | "OPS_MANAGER"
  | "PACKER"
  | "DISPATCHER";

export interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  initials: string;
  role: StaffRole;
}

export interface PartialRefundLog {
  id: string;
  orderId: string;
  orderRef: string;
  amountKobo: number;
  reason: string;
  loggedBy: string;
  createdAt: string;
}

export type PaymentTxStatus =
  | "CONFIRMED"
  | "PENDING_VERIFICATION"
  | "FAILED"
  | "DISPUTED"
  | "REFUNDED";

export interface PaymentAuditEntry {
  id: string;
  action: string;
  note: string;
  actor: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId?: string;
  orderRef: string;
  gateway: "PAYSTACK" | "FLUTTERWAVE";
  gatewayRef: string;
  channel: "Card" | "Bank Transfer" | "USSD";
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  zoneName: string;
  amountKobo: number;
  status: PaymentTxStatus;
  webhookVerified: boolean;
  issueSummary?: string;
  resolutionNote?: string;
  createdAt: string;
  auditTrail: PaymentAuditEntry[];
}

export interface PaymentOverride {
  status?: PaymentTxStatus;
  webhookVerified?: boolean;
  issueSummary?: string;
  resolutionNote?: string;
  auditTrail: PaymentAuditEntry[];
}

const INITIAL_PAYMENT_EXCEPTIONS: PaymentRecord[] = [
  {
    id: "pay-exc-9406",
    orderRef: "FR-2026-9406",
    gateway: "PAYSTACK",
    gatewayRef: "PSK_94064412",
    channel: "Bank Transfer",
    customerName: "Chidinma Eze",
    customerEmail: "chidinma.eze@example.ng",
    customerPhone: "+234 806 312 8840",
    zoneName: "Wuse II",
    amountKobo: 3450000,
    status: "PENDING_VERIFICATION",
    webhookVerified: false,
    issueSummary:
      "Bank transfer initiated; awaiting Paystack settlement confirmation.",
    createdAt: new Date(Date.now() - 1000 * 60 * 38).toISOString(),
    auditTrail: [
      {
        id: "aud-9406-1",
        action: "Checkout Initiated",
        note: "Paystack transfer account generated for Wuse II Saturday box.",
        actor: "Paystack Auto-Verify",
        createdAt: new Date(Date.now() - 1000 * 60 * 38).toISOString(),
      },
    ],
  },
  {
    id: "pay-exc-9407",
    orderRef: "FR-2026-9407",
    gateway: "FLUTTERWAVE",
    gatewayRef: "FLW_94071190",
    channel: "Card",
    customerName: "Ibrahim Danjuma",
    customerEmail: "ibrahim.danjuma@example.ng",
    customerPhone: "+234 803 774 5109",
    zoneName: "Gwarinpa",
    amountKobo: 2600000,
    status: "FAILED",
    webhookVerified: false,
    issueSummary:
      "Card authorization timed out at issuing bank (3DS verification incomplete).",
    createdAt: new Date(Date.now() - 1000 * 60 * 115).toISOString(),
    auditTrail: [
      {
        id: "aud-9407-1",
        action: "Gateway Declined",
        note: "Flutterwave returned status failed: bank OTP timed out.",
        actor: "Flutterwave Auto-Verify",
        createdAt: new Date(Date.now() - 1000 * 60 * 115).toISOString(),
      },
    ],
  },
];

const INITIAL_PAYMENT_OVERRIDES: Record<string, PaymentOverride> = {
  "FR-2026-9402": {
    status: "DISPUTED",
    webhookVerified: true,
    issueSummary:
      "Customer reported duplicate bank debit alert; checking Flutterwave settlement log before resolving.",
    auditTrail: [
      {
        id: "aud-9402-1",
        action: "Issue Flagged",
        note: "Customer shared GTBank debit alert screenshot via support phone.",
        actor: "Operations Desk",
        createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      },
    ],
  },
};

export interface AbujaRider {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  assignedZones: string[];
}

export const ABUJA_RIDERS: AbujaRider[] = [
  {
    id: "rider-musa",
    name: "Musa Ibrahim",
    phone: "+234 803 441 9021",
    vehicle: "Insulated Van #01",
    assignedZones: ["Maitama", "Wuse II", "Asokoro"],
  },
  {
    id: "rider-emeka",
    name: "Emeka Nwankwo",
    phone: "+234 809 772 1184",
    vehicle: "Insulated Van #02",
    assignedZones: ["Gwarinpa", "Jabi / Utako"],
  },
  {
    id: "rider-yusuf",
    name: "Yusuf Abdullahi",
    phone: "+234 816 205 6630",
    vehicle: "Dispatch Bike #03",
    assignedZones: ["Lugbe / Airport Rd", "Jabi / Utako"],
  },
  {
    id: "rider-dan",
    name: "Daniel Oche",
    phone: "+234 805 991 3408",
    vehicle: "Insulated Van #04",
    assignedZones: ["Maitama", "Asokoro", "Gwarinpa"],
  },
];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  SUPER_ADMIN: "Super Admin",
  OPS_MANAGER: "Ops Manager",
  PACKER: "Packer",
  DISPATCHER: "Dispatcher",
};

/**
 * RBAC route access map per architecture_conventions.md & farm_rich_prd.md.
 */
export function canRoleAccessRoute(role: StaffRole, pathname: string): boolean {
  if (role === "SUPER_ADMIN" || role === "OPS_MANAGER") return true;
  if (pathname === "/admin") return true;
  if (role === "PACKER") {
    return (
      pathname.startsWith("/admin/picking-packing") ||
      pathname.startsWith("/admin/orders")
    );
  }
  if (role === "DISPATCHER") {
    return (
      pathname.startsWith("/admin/dispatch") ||
      pathname.startsWith("/admin/orders")
    );
  }
  return false;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function buildInitialOpsOrders(): CustomerOrder[] {
  const satDates = getUpcomingCycleDates("SATURDAY", 4);
  const wedDates = getUpcomingCycleDates("WEDNESDAY", 4);

  return [
    {
      id: "ops-ord-101",
      orderRef: "FR-2026-9401",
      gateway: "PAYSTACK",
      gatewayRef: "PSK_94018821",
      planType: "FOUR_WEEK_MONTHLY",
      status: "PAID",
      zoneId: "maitama",
      zoneName: "Maitama",
      slotId: "slot-sat-am",
      slotLabel: "This Saturday (8:00 AM - 12:00 PM)",
      buyerName: "Amina Okafor",
      buyerEmail: "amina.okafor@example.ng",
      buyerPhone: "+234 803 555 0194",
      isGift: false,
      streetAddress: "14 Nile Street, Maitama District",
      landmark: "Opposite H-Medix Pharmacy",
      gatePassNote: "Call at main security gate for visitor code",
      produceHandlingNote: "Pack washed Ugu and Waterleaf separately",
      substitutionPreference: "CALL_APPROVE",
      subtotalKobo: 8832000,
      discountKobo: 768000,
      deliveryFeeKobo: 600000,
      totalPaidKobo: 9432000,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
      items: [
        {
          id: "ops-oi-101a",
          productId: "box-fm3",
          productNameSnapshot: "Ready-to-Cook Prep Veggies & Fruit Combo",
          lockedUnitPriceKobo: 8832000,
          quantity: 1,
          addonFrequency: "ALL_FOUR_WEEKS",
          isAddon: false,
          type: "box",
          contents: CURATED_BOXES[2].contents,
          addons: [{ name: "Washed & Chopped Ugu", unitPriceKobo: 180000 }],
        },
      ],
      fulfilmentInstances: satDates.map((d, idx) => ({
        id: `ops-fi-101-${idx + 1}`,
        weekNumber: idx + 1,
        scheduledDateLabel: d.label,
        scheduledIsoDate: d.isoDate,
        slotId: "slot-sat-am",
        slotLabel: "8:00 AM - 12:00 PM",
        zoneName: "Maitama",
        streetAddress: "14 Nile Street, Maitama District",
        cutoffTimestamp: d.cutoffIso,
        status: idx === 0 ? "PACKED" : "SCHEDULED",
        riderName: idx === 0 ? "Musa Ibrahim" : undefined,
      })),
    },
    {
      id: "ops-ord-102",
      orderRef: "FR-2026-9402",
      gateway: "FLUTTERWAVE",
      gatewayRef: "FLW_94027119",
      planType: "FOUR_WEEK_MONTHLY",
      status: "PAID",
      zoneId: "gwarinpa",
      zoneName: "Gwarinpa",
      slotId: "slot-sat-am",
      slotLabel: "This Saturday (8:00 AM - 12:00 PM)",
      buyerName: "Zainab Bello",
      buyerEmail: "zainab.bello@example.ng",
      buyerPhone: "+234 809 312 4401",
      isGift: true,
      recipientName: "Alhaji & Hajia Bello",
      recipientPhone: "+234 803 771 2099",
      giftNote: "Fresh fruits & greens for the week with love from London!",
      streetAddress: "House 22, 3rd Avenue, Gwarinpa Estate",
      landmark: "Near Setraco Gate",
      gatePassNote: "Ask security for House 22",
      produceHandlingNote: "Choose slightly firm ripe plantains",
      substitutionPreference: "AUTO_REFUND",
      subtotalKobo: 6808000,
      discountKobo: 592000,
      deliveryFeeKobo: 800000,
      totalPaidKobo: 7608000,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(),
      items: [
        {
          id: "ops-oi-102a",
          productId: "box-fm1",
          productNameSnapshot: "Nigerian Leafy Greens & Soup Bundle",
          lockedUnitPriceKobo: 6808000,
          quantity: 1,
          addonFrequency: "ONCE",
          isAddon: false,
          type: "box",
          contents: CURATED_BOXES[0].contents,
        },
        {
          id: "ops-oi-102b",
          productId: "prod-pineapple",
          productNameSnapshot: "Sweet Pineapple & Banana Pack",
          lockedUnitPriceKobo: 480000,
          quantity: 1,
          addonFrequency: "ONCE",
          isAddon: true,
          type: "item",
        },
      ],
      fulfilmentInstances: satDates.map((d, idx) => ({
        id: `ops-fi-102-${idx + 1}`,
        weekNumber: idx + 1,
        scheduledDateLabel: d.label,
        scheduledIsoDate: d.isoDate,
        slotId: "slot-sat-am",
        slotLabel: "8:00 AM - 12:00 PM",
        zoneName: "Gwarinpa",
        streetAddress: "House 22, 3rd Avenue, Gwarinpa Estate",
        cutoffTimestamp: d.cutoffIso,
        status: idx === 0 ? "OUT_FOR_DELIVERY" : "SCHEDULED",
        riderName: idx === 0 ? "Emeka Nwankwo" : undefined,
      })),
    },
    {
      id: "ops-ord-103",
      orderRef: "FR-2026-9403",
      gateway: "PAYSTACK",
      gatewayRef: "PSK_94035512",
      planType: "ONE_TIME_WEEKLY",
      status: "PAID",
      zoneId: "wuse2",
      zoneName: "Wuse II",
      slotId: "slot-sat-am",
      slotLabel: "This Saturday (8:00 AM - 12:00 PM)",
      buyerName: "Chinedu Eze",
      buyerEmail: "chinedu.eze@example.ng",
      buyerPhone: "+234 812 889 3102",
      isGift: false,
      streetAddress: "Plot 48 Aminu Kano Crescent, Wuse II",
      landmark: "Behind Banex Plaza",
      gatePassNote: "Drop at reception desk if unavailable",
      substitutionPreference: "CALL_APPROVE",
      subtotalKobo: 2200000,
      discountKobo: 0,
      deliveryFeeKobo: 150000,
      totalPaidKobo: 2350000,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      items: [
        {
          id: "ops-oi-103a",
          productId: "box-fm2",
          productNameSnapshot: "Fresh Salad, Stew & Stir-Fry Box",
          lockedUnitPriceKobo: 2200000,
          quantity: 1,
          addonFrequency: "ONCE",
          isAddon: false,
          type: "box",
          contents: CURATED_BOXES[1].contents,
        },
      ],
      fulfilmentInstances: [
        {
          id: "ops-fi-103-1",
          weekNumber: 1,
          scheduledDateLabel: satDates[0].label,
          scheduledIsoDate: satDates[0].isoDate,
          slotId: "slot-sat-am",
          slotLabel: "8:00 AM - 12:00 PM",
          zoneName: "Wuse II",
          streetAddress: "Plot 48 Aminu Kano Crescent, Wuse II",
          cutoffTimestamp: satDates[0].cutoffIso,
          status: "LOCKED_FOR_PROCUREMENT",
        },
      ],
    },
    {
      id: "ops-ord-104",
      orderRef: "FR-2026-9404",
      gateway: "PAYSTACK",
      gatewayRef: "PSK_94041198",
      planType: "FOUR_WEEK_MONTHLY",
      status: "PAID",
      zoneId: "asokoro",
      zoneName: "Asokoro",
      slotId: "slot-wed-am",
      slotLabel: "Next Wednesday (9:00 AM - 1:00 PM)",
      buyerName: "Dr. Tunde Adebayo",
      buyerEmail: "tunde.adebayo@example.ng",
      buyerPhone: "+234 805 400 7781",
      isGift: false,
      streetAddress: "9 Nelson Mandela Street, Asokoro",
      landmark: "Near ECOWAS Secretariat",
      gatePassNote: "Guard will open side gate",
      produceHandlingNote: "Keep okro dry and unwashed",
      substitutionPreference: "CALL_APPROVE",
      subtotalKobo: 6072000,
      discountKobo: 528000,
      deliveryFeeKobo: 600000,
      totalPaidKobo: 6672000,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      items: [
        {
          id: "ops-oi-104a",
          productId: "box-fm4",
          productNameSnapshot: "One-Soup Wonder Essentials",
          lockedUnitPriceKobo: 6072000,
          quantity: 1,
          addonFrequency: "ALL_FOUR_WEEKS",
          isAddon: false,
          type: "box",
          contents: CURATED_BOXES[3].contents,
        },
      ],
      fulfilmentInstances: wedDates.map((d, idx) => ({
        id: `ops-fi-104-${idx + 1}`,
        weekNumber: idx + 1,
        scheduledDateLabel: d.label,
        scheduledIsoDate: d.isoDate,
        slotId: "slot-wed-am",
        slotLabel: "9:00 AM - 1:00 PM",
        zoneName: "Asokoro",
        streetAddress: "9 Nelson Mandela Street, Asokoro",
        cutoffTimestamp: d.cutoffIso,
        status: idx === 0 ? "DELIVERED" : "SCHEDULED",
        riderName: idx === 0 ? "Daniel Oche" : undefined,
      })),
    },
    {
      id: "ops-ord-105",
      orderRef: "FR-2026-9405",
      gateway: "FLUTTERWAVE",
      gatewayRef: "FLW_94059032",
      planType: "ONE_TIME_WEEKLY",
      status: "PAID",
      zoneId: "lugbe",
      zoneName: "Lugbe / Airport Rd",
      slotId: "slot-sat-am",
      slotLabel: "This Saturday (8:00 AM - 12:00 PM)",
      buyerName: "Sadiq Mohammed",
      buyerEmail: "sadiq.mohammed@example.ng",
      buyerPhone: "+234 816 551 0982",
      isGift: false,
      streetAddress: "Block C, Flat 4, Trademore Estate, Lugbe",
      landmark: "Trademore Phase 2 Gate",
      gatePassNote: "Call 10 mins before arrival at gate",
      substitutionPreference: "AUTO_REFUND",
      subtotalKobo: 2920000,
      discountKobo: 0,
      deliveryFeeKobo: 250000,
      totalPaidKobo: 3170000,
      createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      items: [
        {
          id: "ops-oi-105a",
          productId: "box-fm3",
          productNameSnapshot: "Ready-to-Cook Prep Veggies & Fruit Combo",
          lockedUnitPriceKobo: 2400000,
          quantity: 1,
          addonFrequency: "ONCE",
          isAddon: false,
          type: "box",
          contents: CURATED_BOXES[2].contents,
        },
        {
          id: "ops-oi-105b",
          productId: "prod-stew",
          productNameSnapshot: "Tatashe, Atarodo & Onion Stew Base",
          lockedUnitPriceKobo: 520000,
          quantity: 1,
          addonFrequency: "ONCE",
          isAddon: true,
          type: "item",
        },
      ],
      fulfilmentInstances: [
        {
          id: "ops-fi-105-1",
          weekNumber: 1,
          scheduledDateLabel: satDates[0].label,
          scheduledIsoDate: satDates[0].isoDate,
          slotId: "slot-sat-am",
          slotLabel: "8:00 AM - 12:00 PM",
          zoneName: "Lugbe / Airport Rd",
          streetAddress: "Block C, Flat 4, Trademore Estate, Lugbe",
          cutoffTimestamp: satDates[0].cutoffIso,
          status: "PACKED",
          riderName: "Yusuf Abdullahi",
        },
      ],
    },
  ];
}

interface AdminStoreState {
  staff: StaffMember | null;
  isAuthenticated: boolean;
  opsOrders: CustomerOrder[];
  riders: AbujaRider[];
  boxes: CuratedBox[];
  produceItems: IndividualProduceItem[];
  zones: DeliveryZone[];
  slots: DeliverySlot[];
  refundLogs: PartialRefundLog[];
  paymentExceptions: PaymentRecord[];
  paymentOverrides: Record<string, PaymentOverride>;
  pickedKeys: string[];
  packedSlipItems: Record<string, string[]>;
  cutoffRuleDay: string;
  cutoffRuleTime: string;

  staffSignIn: (payload: {
    fullName: string;
    email: string;
    role: StaffRole;
  }) => void;
  staffSignOut: () => void;
  switchRolePreview: (role: StaffRole) => void;

  updateFulfilmentStatus: (
    orderId: string,
    instanceId: string,
    status: FulfilmentStatus
  ) => void;
  assignRiderToInstance: (
    orderId: string,
    instanceId: string,
    riderName: string
  ) => void;
  assignRiderToZoneBatch: (zoneName: string, riderName: string) => number;
  dispatchZoneBatchOut: (zoneName: string) => number;
  addRider: (rider: Omit<AbujaRider, "id">) => void;
  updateRider: (riderId: string, patch: Partial<Omit<AbujaRider, "id">>) => void;
  removeRider: (riderId: string) => void;
  logPartialRefund: (payload: {
    orderId: string;
    orderRef: string;
    amountKobo: number;
    reason: string;
  }) => void;
  confirmPaymentTransaction: (payload: {
    orderRef: string;
    note: string;
  }) => void;
  flagPaymentIssue: (payload: {
    orderRef: string;
    issueSummary: string;
    status: "DISPUTED" | "FAILED";
  }) => void;
  resolvePaymentIssue: (payload: {
    orderRef: string;
    resolutionNote: string;
    nextStatus: "CONFIRMED" | "REFUNDED";
  }) => void;

  updateBox: (
    boxId: string,
    patch: Partial<
      Pick<
        CuratedBox,
        | "code"
        | "name"
        | "badge"
        | "badgeStyle"
        | "description"
        | "weeklyPriceKobo"
        | "monthlyPriceKobo"
        | "contents"
        | "imageUrl"
        | "galleryImages"
      >
    >
  ) => void;
  addBox: (box: Omit<CuratedBox, "id" | "category">) => void;
  deleteBox: (boxId: string) => void;
  updateProduceItem: (
    itemId: string,
    patch: Partial<
      Pick<
        IndividualProduceItem,
        | "name"
        | "unitLabel"
        | "category"
        | "priceKobo"
        | "stockStatus"
        | "imageUrl"
        | "galleryImages"
      >
    >
  ) => void;
  addProduceItem: (item: Omit<IndividualProduceItem, "id" | "statusLabel">) => void;
  deleteProduceItem: (itemId: string) => void;

  updateZone: (
    zoneId: string,
    patch: Partial<
      Pick<DeliveryZone, "name" | "deliveryFeeKobo" | "isActive" | "tierName">
    >
  ) => void;
  addZone: (zone: Omit<DeliveryZone, "id">) => void;
  updateSlot: (
    slotId: string,
    patch: Partial<
      Pick<
        DeliverySlot,
        | "dayOfWeek"
        | "dayLabel"
        | "timeWindow"
        | "maxCapacity"
        | "slotsLeft"
        | "status"
        | "note"
      >
    >
  ) => void;
  addSlot: (slot: Omit<DeliverySlot, "id">) => void;
  togglePickedKey: (key: string) => void;
  clearPickedKeys: () => void;
  setSlipPackedItems: (orderId: string, packedKeys: string[]) => void;
}

function stockStatusToLabel(status: StockStatus): string {
  if (status === "OUT_OF_STOCK") return "Out of Stock";
  if (status === "LIMITED") return "Limited Harvest";
  return "In Stock for Sat Cycle";
}

export const useAdminStore = create<AdminStoreState>()(
  persist(
    (set, get) => ({
      staff: null,
      isAuthenticated: false,
      opsOrders: buildInitialOpsOrders(),
      riders: ABUJA_RIDERS,
      boxes: CURATED_BOXES,
      produceItems: INDIVIDUAL_ITEMS,
      zones: ABUJA_ZONES,
      slots: DELIVERY_SLOTS,
      refundLogs: [],
      paymentExceptions: INITIAL_PAYMENT_EXCEPTIONS,
      paymentOverrides: INITIAL_PAYMENT_OVERRIDES,
      pickedKeys: [],
      packedSlipItems: {},
      cutoffRuleDay: "Thursday",
      cutoffRuleTime: "18:00 WAT (Africa/Lagos)",

      staffSignIn: ({ fullName, email, role }) => {
        const cleanName = fullName.trim() || "Operations Lead";
        set({
          isAuthenticated: true,
          staff: {
            id: `staff-${Date.now()}`,
            fullName: cleanName,
            email: email.trim(),
            initials: computeInitials(cleanName),
            role,
          },
        });
      },

      staffSignOut: () => set({ staff: null, isAuthenticated: false }),

      switchRolePreview: (role) => {
        const current = get().staff;
        if (!current) return;
        set({ staff: { ...current, role } });
      },

      updateFulfilmentStatus: (orderId, instanceId, status) => {
        set((state) => ({
          opsOrders: state.opsOrders.map((ord) =>
            ord.id !== orderId
              ? ord
              : {
                  ...ord,
                  fulfilmentInstances: ord.fulfilmentInstances.map((inst) =>
                    inst.id !== instanceId ? inst : { ...inst, status }
                  ),
                }
          ),
        }));
      },

      assignRiderToInstance: (orderId, instanceId, riderName) => {
        set((state) => ({
          opsOrders: state.opsOrders.map((ord) =>
            ord.id !== orderId
              ? ord
              : {
                  ...ord,
                  fulfilmentInstances: ord.fulfilmentInstances.map((inst) =>
                    inst.id !== instanceId ? inst : { ...inst, riderName }
                  ),
                }
          ),
        }));
      },

      assignRiderToZoneBatch: (zoneName, riderName) => {
        let updated = 0;
        set((state) => ({
          opsOrders: state.opsOrders.map((ord) => ({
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

      dispatchZoneBatchOut: (zoneName) => {
        let updated = 0;
        set((state) => ({
          opsOrders: state.opsOrders.map((ord) => ({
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

      addRider: (rider) => {
        const created: AbujaRider = {
          ...rider,
          id: `rider-${Date.now()}`,
        };
        set((state) => ({ riders: [...state.riders, created] }));
      },

      updateRider: (riderId, patch) => {
        set((state) => ({
          riders: state.riders.map((r) =>
            r.id === riderId ? { ...r, ...patch } : r
          ),
        }));
      },

      removeRider: (riderId) => {
        set((state) => ({
          riders: state.riders.filter((r) => r.id !== riderId),
        }));
      },

      logPartialRefund: ({ orderId, orderRef, amountKobo, reason }) => {
        const staffName = get().staff?.fullName || "Admin Staff";
        const now = new Date().toISOString();
        const cleanKobo = Math.trunc(amountKobo);
        const log: PartialRefundLog = {
          id: `ref-${Date.now()}`,
          orderId,
          orderRef,
          amountKobo: cleanKobo,
          reason: reason.trim(),
          loggedBy: staffName,
          createdAt: now,
        };
        const auditEntry: PaymentAuditEntry = {
          id: `aud-ref-${Date.now()}`,
          action: "Partial Refund Logged",
          note: `₦${(cleanKobo / 100).toLocaleString("en-NG")} refunded. Reason: ${reason.trim()}`,
          actor: staffName,
          createdAt: now,
        };
        set((state) => {
          const prevOverride = state.paymentOverrides[orderRef];
          const isException = state.paymentExceptions.some(
            (p) => p.orderRef === orderRef
          );
          return {
            refundLogs: [log, ...state.refundLogs],
            paymentExceptions: isException
              ? state.paymentExceptions.map((p) =>
                  p.orderRef !== orderRef
                    ? p
                    : { ...p, auditTrail: [auditEntry, ...p.auditTrail] }
                )
              : state.paymentExceptions,
            paymentOverrides: isException
              ? state.paymentOverrides
              : {
                  ...state.paymentOverrides,
                  [orderRef]: {
                    ...prevOverride,
                    auditTrail: [
                      auditEntry,
                      ...(prevOverride?.auditTrail || []),
                    ],
                  },
                },
          };
        });
      },

      confirmPaymentTransaction: ({ orderRef, note }) => {
        const staffName = get().staff?.fullName || "Admin Staff";
        const now = new Date().toISOString();
        const cleanNote =
          note.trim() || "Verified settlement on payment gateway dashboard.";
        const auditEntry: PaymentAuditEntry = {
          id: `aud-cnf-${Date.now()}`,
          action: "Payment Confirmed",
          note: cleanNote,
          actor: staffName,
          createdAt: now,
        };
        set((state) => {
          const isException = state.paymentExceptions.some(
            (p) => p.orderRef === orderRef
          );
          if (isException) {
            return {
              paymentExceptions: state.paymentExceptions.map((p) =>
                p.orderRef !== orderRef
                  ? p
                  : {
                      ...p,
                      status: "CONFIRMED",
                      webhookVerified: true,
                      issueSummary: undefined,
                      resolutionNote: cleanNote,
                      auditTrail: [auditEntry, ...p.auditTrail],
                    }
              ),
            };
          }
          const prev = state.paymentOverrides[orderRef];
          return {
            paymentOverrides: {
              ...state.paymentOverrides,
              [orderRef]: {
                ...prev,
                status: "CONFIRMED",
                webhookVerified: true,
                issueSummary: undefined,
                resolutionNote: cleanNote,
                auditTrail: [auditEntry, ...(prev?.auditTrail || [])],
              },
            },
          };
        });
      },

      flagPaymentIssue: ({ orderRef, issueSummary, status }) => {
        const staffName = get().staff?.fullName || "Admin Staff";
        const now = new Date().toISOString();
        const cleanIssue = issueSummary.trim();
        const auditEntry: PaymentAuditEntry = {
          id: `aud-flg-${Date.now()}`,
          action:
            status === "FAILED" ? "Marked Payment Failed" : "Issue Flagged",
          note: cleanIssue,
          actor: staffName,
          createdAt: now,
        };
        set((state) => {
          const isException = state.paymentExceptions.some(
            (p) => p.orderRef === orderRef
          );
          if (isException) {
            return {
              paymentExceptions: state.paymentExceptions.map((p) =>
                p.orderRef !== orderRef
                  ? p
                  : {
                      ...p,
                      status,
                      issueSummary: cleanIssue,
                      auditTrail: [auditEntry, ...p.auditTrail],
                    }
              ),
            };
          }
          const prev = state.paymentOverrides[orderRef];
          return {
            paymentOverrides: {
              ...state.paymentOverrides,
              [orderRef]: {
                ...prev,
                status,
                issueSummary: cleanIssue,
                auditTrail: [auditEntry, ...(prev?.auditTrail || [])],
              },
            },
          };
        });
      },

      resolvePaymentIssue: ({ orderRef, resolutionNote, nextStatus }) => {
        const staffName = get().staff?.fullName || "Admin Staff";
        const now = new Date().toISOString();
        const cleanResolution = resolutionNote.trim();
        const auditEntry: PaymentAuditEntry = {
          id: `aud-res-${Date.now()}`,
          action:
            nextStatus === "REFUNDED"
              ? "Resolved via Full Refund"
              : "Issue Resolved & Confirmed",
          note: cleanResolution,
          actor: staffName,
          createdAt: now,
        };
        set((state) => {
          const isException = state.paymentExceptions.some(
            (p) => p.orderRef === orderRef
          );
          if (isException) {
            return {
              paymentExceptions: state.paymentExceptions.map((p) =>
                p.orderRef !== orderRef
                  ? p
                  : {
                      ...p,
                      status: nextStatus,
                      webhookVerified:
                        nextStatus === "CONFIRMED" ? true : p.webhookVerified,
                      issueSummary: undefined,
                      resolutionNote: cleanResolution,
                      auditTrail: [auditEntry, ...p.auditTrail],
                    }
              ),
            };
          }
          const prev = state.paymentOverrides[orderRef];
          return {
            paymentOverrides: {
              ...state.paymentOverrides,
              [orderRef]: {
                ...prev,
                status: nextStatus,
                webhookVerified:
                  nextStatus === "CONFIRMED"
                    ? true
                    : (prev?.webhookVerified ?? true),
                issueSummary: undefined,
                resolutionNote: cleanResolution,
                auditTrail: [auditEntry, ...(prev?.auditTrail || [])],
              },
            },
          };
        });
      },

      updateBox: (boxId, patch) => {
        set((state) => ({
          boxes: state.boxes.map((box) =>
            box.id === boxId ? { ...box, ...patch } : box
          ),
        }));
      },

      addBox: (box) => {
        const created: CuratedBox = {
          ...box,
          id: `box-${Date.now()}`,
          category: "Curated Boxes",
        };
        set((state) => ({ boxes: [...state.boxes, created] }));
      },

      deleteBox: (boxId) => {
        set((state) => ({
          boxes: state.boxes.filter((b) => b.id !== boxId),
        }));
      },

      updateProduceItem: (itemId, patch) => {
        set((state) => ({
          produceItems: state.produceItems.map((item) =>
            item.id !== itemId
              ? item
              : {
                  ...item,
                  ...patch,
                  statusLabel: patch.stockStatus
                    ? stockStatusToLabel(patch.stockStatus)
                    : item.statusLabel,
                }
          ),
        }));
      },

      addProduceItem: (item) => {
        const created: IndividualProduceItem = {
          ...item,
          id: `prod-${Date.now()}`,
          statusLabel: stockStatusToLabel(item.stockStatus),
        };
        set((state) => ({ produceItems: [created, ...state.produceItems] }));
      },

      deleteProduceItem: (itemId) => {
        set((state) => ({
          produceItems: state.produceItems.filter((item) => item.id !== itemId),
        }));
      },

      updateZone: (zoneId, patch) => {
        set((state) => ({
          zones: state.zones.map((z) =>
            z.id === zoneId ? { ...z, ...patch } : z
          ),
        }));
      },

      addZone: (zone) => {
        const slug = zone.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        const created: DeliveryZone = {
          ...zone,
          id: `${slug || "zone"}-${Date.now()}`,
        };
        set((state) => ({ zones: [...state.zones, created] }));
      },

      updateSlot: (slotId, patch) => {
        set((state) => ({
          slots: state.slots.map((s) => {
            if (s.id !== slotId) return s;
            const nextSlotsLeft =
              patch.slotsLeft !== undefined ? patch.slotsLeft : s.slotsLeft;
            const nextMax =
              patch.maxCapacity !== undefined
                ? patch.maxCapacity
                : s.maxCapacity;
            const clampedLeft = Math.max(0, Math.min(nextSlotsLeft, nextMax));
            const nextStatus =
              patch.status || (clampedLeft === 0 ? "full" : "open");
            return {
              ...s,
              ...patch,
              maxCapacity: nextMax,
              slotsLeft: nextStatus === "full" ? 0 : clampedLeft,
              status: nextStatus,
            };
          }),
        }));
      },

      addSlot: (slot) => {
        const clampedLeft = Math.max(
          0,
          Math.min(slot.slotsLeft, slot.maxCapacity)
        );
        const created: DeliverySlot = {
          ...slot,
          id: `slot-${Date.now()}`,
          slotsLeft: slot.status === "full" ? 0 : clampedLeft,
          status: clampedLeft === 0 ? "full" : slot.status,
        };
        set((state) => ({ slots: [...state.slots, created] }));
      },

      togglePickedKey: (key) => {
        set((state) => ({
          pickedKeys: state.pickedKeys.includes(key)
            ? state.pickedKeys.filter((k) => k !== key)
            : [...state.pickedKeys, key],
        }));
      },

      clearPickedKeys: () => set({ pickedKeys: [] }),

      setSlipPackedItems: (orderId, packedKeys) => {
        set((state) => ({
          packedSlipItems: {
            ...state.packedSlipItems,
            [orderId]: packedKeys,
          },
        }));
      },
    }),
    {
      name: "farm-rich-admin-ops-v1",
      merge: (persistedState, currentState) => {
        const persisted = (persistedState || {}) as Partial<AdminStoreState>;
        const localBoxById = new Map(CURATED_BOXES.map((b) => [b.id, b]));
        const localItemById = new Map(INDIVIDUAL_ITEMS.map((i) => [i.id, i]));

        const isExternalSeed = (url?: string) =>
          Boolean(
            url &&
              (url.startsWith("https://images.unsplash.com/") ||
                url.startsWith("https://placehold.co/"))
          );

        const migratedBoxes = persisted.boxes
          ? persisted.boxes.map((box) => {
              const seed = localBoxById.get(box.id);
              const nextImage = isExternalSeed(box.imageUrl)
                ? seed?.imageUrl || "/images/produce-default.jpg"
                : box.imageUrl;
              const nextFallback = isExternalSeed(box.fallbackImageUrl)
                ? "/images/produce-default.jpg"
                : box.fallbackImageUrl;
              const nextGallery = box.galleryImages?.map((img) =>
                isExternalSeed(img) ? nextImage : img
              );
              return {
                ...box,
                imageUrl: nextImage,
                fallbackImageUrl: nextFallback,
                galleryImages: nextGallery,
              };
            })
          : currentState.boxes;

        const migratedProduce = persisted.produceItems
          ? persisted.produceItems.map((item) => {
              const seed = localItemById.get(item.id);
              const nextImage = isExternalSeed(item.imageUrl)
                ? seed?.imageUrl || "/images/produce-default.jpg"
                : item.imageUrl;
              const nextFallback = isExternalSeed(item.fallbackImageUrl)
                ? "/images/produce-default.jpg"
                : item.fallbackImageUrl;
              const nextGallery = item.galleryImages?.map((img) =>
                isExternalSeed(img) ? nextImage : img
              );
              return {
                ...item,
                imageUrl: nextImage,
                fallbackImageUrl: nextFallback,
                galleryImages: nextGallery,
              };
            })
          : currentState.produceItems;

        return {
          ...currentState,
          ...persisted,
          boxes: migratedBoxes,
          produceItems: migratedProduce,
        };
      },
      partialize: (state) => ({
        staff: state.staff,
        isAuthenticated: state.isAuthenticated,
        opsOrders: state.opsOrders,
        riders: state.riders,
        boxes: state.boxes,
        produceItems: state.produceItems,
        zones: state.zones,
        slots: state.slots,
        refundLogs: state.refundLogs,
        paymentExceptions: state.paymentExceptions,
        paymentOverrides: state.paymentOverrides,
        pickedKeys: state.pickedKeys,
        packedSlipItems: state.packedSlipItems,
      }),
    }
  )
);
