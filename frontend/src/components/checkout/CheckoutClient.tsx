"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import {
  ABUJA_ZONES,
  CURATED_BOXES,
  DELIVERY_SLOTS,
  SUBSTITUTION_PREFERENCES,
  type CuratedBox,
  type CustomerOrder,
  type DeliverySlot,
  type DeliveryZone,
  type FulfilmentInstance,
  type OrderItemSnapshot,
} from "@/lib/catalogData";
import {
  CheckoutFormSchema,
  type PaymentGateway,
  type SubstitutionPreference,
} from "@/lib/validators";
import {
  formatKoboToNaira,
  getUpcomingCycleDates,
  isBeforeCutoffWAT,
  normalizeNigerianPhone,
} from "@/lib/format";
import {
  computeCartTotalsKobo,
  computeEntryTotalKobo,
  useCartStore,
} from "@/store/useCartStore";
import { useAuthStore } from "@/store/useAuthStore";
import { AbujaZoneSelector } from "@/components/checkout/AbujaZoneSelector";
import { GiftRecipientCard } from "@/components/checkout/GiftRecipientCard";
import { FulfilmentTimeline } from "@/components/checkout/FulfilmentTimeline";
import { PaymentSheet } from "@/components/checkout/PaymentSheet";

interface CheckoutClientProps {
  boxes?: CuratedBox[];
  zones?: DeliveryZone[];
  slots?: DeliverySlot[];
  serverCutoffIso?: string;
}

export function CheckoutClient({
  boxes = CURATED_BOXES,
  zones = ABUJA_ZONES,
  slots = DELIVERY_SLOTS,
  serverCutoffIso,
}: CheckoutClientProps) {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  const items = useCartStore((s) => s.items);
  const planType = useCartStore((s) => s.planType);
  const setPlanType = useCartStore((s) => s.setPlanType);
  const selectedSlotId = useCartStore((s) => s.selectedSlotId);
  const setSelectedSlotId = useCartStore((s) => s.setSelectedSlotId);
  const selectedZoneId = useCartStore((s) => s.selectedZoneId);
  const setSelectedZoneId = useCartStore((s) => s.setSelectedZoneId);
  const updateItemQty = useCartStore((s) => s.updateItemQty);
  const updateItemFrequency = useCartStore((s) => s.updateItemFrequency);
  const removeItem = useCartStore((s) => s.removeItem);
  const showToast = useCartStore((s) => s.showToast);

  const user = useAuthStore((s) => s.user);
  const isSignedIn = useAuthStore((s) => s.isSignedIn);
  const savedAddresses = useAuthStore((s) => s.savedAddresses);
  const signOut = useAuthStore((s) => s.signOut);
  const addOrder = useAuthStore((s) => s.addOrder);
  const addSavedAddress = useAuthStore((s) => s.addSavedAddress);
  const clearCart = useCartStore((s) => s.clearCart);

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [activeSavedAddrId, setActiveSavedAddrId] = useState<string>("new");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [gatePassNote, setGatePassNote] = useState("");
  const [produceHandlingNote, setProduceHandlingNote] = useState("");

  const [isGift, setIsGift] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [giftNote, setGiftNote] = useState("");

  const [substitutionPref, setSubstitutionPref] =
    useState<SubstitutionPreference>("CALL_APPROVE");
  const [saveNewAddressToAccount, setSaveNewAddressToAccount] = useState(true);
  const [gateway, setGateway] = useState<PaymentGateway>("PAYSTACK");
  const [acceptedPolicy, setAcceptedPolicy] = useState(true);
  const [policyDrawerOpen, setPolicyDrawerOpen] = useState(false);
  const [expandedBoxUid, setExpandedBoxUid] = useState<string | null>(null);

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [slotConflictNotice, setSlotConflictNotice] = useState<string | null>(
    null
  );
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const hasPrefilledAccountRef = useRef(false);

  function clearFieldError(field: string) {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Non-destructive slot conflict detection: if a pre-selected slot filled up, preserve form & prompt re-selection
  useEffect(() => {
    if (!hydrated) return;
    const requestedSlot = slots.find((s) => s.id === selectedSlotId);
    if (requestedSlot && requestedSlot.status === "full") {
      const nextOpen = slots.find((s) => s.status === "open");
      setSlotConflictNotice(
        `Your previously selected window (${requestedSlot.dayLabel}, ${requestedSlot.timeWindow}) just reached capacity. Your delivery address is preserved. Please confirm an open Abuja window below.`
      );
      if (nextOpen) {
        setSelectedSlotId(nextOpen.id);
      }
    }
  }, [hydrated, slots, selectedSlotId, setSelectedSlotId]);

  useEffect(() => {
    if (!hydrated) return;
    if (!isSignedIn || !user) {
      hasPrefilledAccountRef.current = false;
      return;
    }
    if (hasPrefilledAccountRef.current) return;
    hasPrefilledAccountRef.current = true;

    const defaultAddr =
      savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
    setFullName((prev) => prev || user.fullName);
    setPhone((prev) => prev || user.phone);
    setEmail((prev) => prev || user.email);
    if (user.defaultSubstitutionPreference) {
      setSubstitutionPref(user.defaultSubstitutionPreference);
    }
    if (defaultAddr) {
      setActiveSavedAddrId(defaultAddr.id);
      setStreetAddress((prev) => prev || defaultAddr.streetAddress);
      setLandmark((prev) => prev || defaultAddr.landmark);
      setGatePassNote((prev) => prev || defaultAddr.gatePassNote);
      setProduceHandlingNote((prev) => prev || defaultAddr.produceHandlingNote);
      setSelectedZoneId(defaultAddr.zoneId);
    }
  }, [hydrated, isSignedIn, user, savedAddresses, setSelectedZoneId]);

  const isMonthly = planType === "FOUR_WEEK_MONTHLY";
  const activeZone =
    zones.find((z) => z.id === selectedZoneId) || zones[0] || ABUJA_ZONES[0];
  const activeSlot =
    slots.find((s) => s.id === selectedSlotId && s.status === "open") ||
    slots.find((s) => s.status === "open") ||
    slots[0];
  const totals = computeCartTotalsKobo(items, planType, activeZone.id);

  function applySavedAddress(addrId: string, silent = false) {
    const found = savedAddresses.find((a) => a.id === addrId);
    if (!found) return;
    setActiveSavedAddrId(found.id);
    setFullName(found.fullName);
    setPhone(found.phone);
    setEmail(found.email);
    setStreetAddress(found.streetAddress);
    setLandmark(found.landmark);
    setGatePassNote(found.gatePassNote);
    setProduceHandlingNote(found.produceHandlingNote);
    setSelectedZoneId(found.zoneId);
    if (!activeSlot || activeSlot.status === "full") {
      setSlotConflictNotice(
        "All current delivery windows in this cycle are full. Please choose an available window when the next cycle opens."
      );
      setActiveStep(2);
      document
        .getElementById("chk-step-schedule")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("Please select an open Abuja delivery window.");
      return;
    }

    if (serverCutoffIso && !isBeforeCutoffWAT(serverCutoffIso)) {
      setSlotConflictNotice(
        "The Thursday 6:00 PM WAT cut-off for the previous cycle just passed. Your delivery schedule has rolled forward to the next eligible Abuja harvest cycle."
      );
    }

    setFormErrors({});
    if (!silent) showToast(`Auto-filled "${found.label}".`);
  }

  function handleNewAddress() {
    setActiveSavedAddrId("new");
    setStreetAddress("");
    setLandmark("");
    setGatePassNote("");
    setProduceHandlingNote("");
    showToast("Enter your new Abuja street address and landmark.");
  }

  function handleSignOutToGuest() {
    signOut();
    setActiveSavedAddrId("new");
    setFullName("");
    setPhone("");
    setEmail("");
    setStreetAddress("");
    setLandmark("");
    setGatePassNote("");
    setProduceHandlingNote("");
    showToast("Guest checkout active. Enter your delivery details below.");
  }

  function handleOpenPaymentSheet() {
    if (items.length === 0) {
      showToast("Your basket is empty. Add a curated box first.");
      return;
    }

    const parsed = CheckoutFormSchema.safeParse({
      fullName,
      phone,
      email,
      isGift,
      recipientName,
      recipientPhone,
      giftNote,
      zoneId: selectedZoneId,
      streetAddress,
      landmark,
      gatePassNote,
      produceHandlingNote,
      slotId: activeSlot.id,
      substitutionPreference: substitutionPref,
      gateway,
      acceptedPolicy,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFormErrors(nextErrors);
      setActiveStep(1);

      const fieldIdMap: Record<string, string> = {
        fullName: "chk-name",
        phone: "chk-phone",
        email: "chk-email",
        recipientName: "chk-rec-name",
        recipientPhone: "chk-rec-phone",
        streetAddress: "chk-address",
        landmark: "chk-landmark",
      };
      const firstKey = String(parsed.error.issues[0]?.path[0] || "");
      const targetEl = fieldIdMap[firstKey]
        ? document.getElementById(fieldIdMap[firstKey])
        : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        targetEl.focus({ preventScroll: true });
      }

      showToast(
        parsed.error.issues[0]?.message ||
          "Please complete all required Abuja delivery fields."
      );
      return;
    }

    if (!activeSlot || activeSlot.status === "full") {
      setSlotConflictNotice(
        "All current delivery windows in this cycle are full. Please choose an available window when the next cycle opens."
      );
      setActiveStep(2);
      document
        .getElementById("chk-step-schedule")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("Please select an open Abuja delivery window.");
      return;
    }

    if (serverCutoffIso && !isBeforeCutoffWAT(serverCutoffIso)) {
      setSlotConflictNotice(
        "The Thursday 6:00 PM WAT cut-off for the previous cycle just passed. Your delivery schedule has rolled forward to the next eligible Abuja harvest cycle."
      );
    }

    setFormErrors({});
    setActiveStep(3);
    setIsVerifyingPayment(false);
    setPaymentSheetOpen(true);
  }

  function handleConfirmPayment() {
    setIsVerifyingPayment(true);

    setTimeout(() => {
      const weeks = isMonthly ? 4 : 1;
      const upcomingDates = getUpcomingCycleDates(activeSlot.dayOfWeek, weeks);
      const orderRef = `FR-2026-${Math.floor(8500 + Math.random() * 1400)}`;
      const gatewayRef = `${gateway === "PAYSTACK" ? "PSK_" : "FLW_"}${Math.floor(
        10000000 + Math.random() * 89999999
      )}`;

      const orderItems: OrderItemSnapshot[] = items.map((entry, idx) => {
        const lineTotalKobo = computeEntryTotalKobo(entry, planType);
        const boxMeta =
          entry.type === "box"
            ? boxes.find((b) => b.id === entry.refId)
            : undefined;
        return {
          id: `oi-${Date.now()}-${idx}`,
          productId: entry.refId,
          productNameSnapshot: entry.name,
          lockedUnitPriceKobo: Math.trunc(lineTotalKobo / entry.qty),
          quantity: entry.qty,
          addonFrequency: entry.addonFrequency,
          isAddon: entry.type === "item",
          type: entry.type,
          contents: boxMeta?.contents,
          addons:
            entry.type === "box"
              ? entry.addons.map((a) => ({
                  name: a.name,
                  unitPriceKobo: a.unitPriceKobo,
                }))
              : undefined,
        };
      });

      const fulfilmentInstances: FulfilmentInstance[] = upcomingDates.map(
        (d, idx) => ({
          id: `fi-${orderRef}-${idx + 1}`,
          weekNumber: idx + 1,
          scheduledDateLabel: d.label,
          scheduledIsoDate: d.isoDate,
          slotId: activeSlot.id,
          slotLabel: activeSlot.timeWindow,
          zoneName: activeZone.name,
          streetAddress: streetAddress.trim(),
          cutoffTimestamp: d.cutoffIso,
          status: "SCHEDULED",
        })
      );

      const newOrder: CustomerOrder = {
        id: `ord-${Date.now()}`,
        orderRef,
        gateway,
        gatewayRef,
        planType,
        status: "PAID",
        zoneId: activeZone.id,
        zoneName: activeZone.name,
        slotId: activeSlot.id,
        slotLabel: `${activeSlot.dayLabel} (${activeSlot.timeWindow})`,
        buyerName: fullName.trim(),
        buyerEmail: email.trim(),
        buyerPhone: `+234 ${phone.trim()}`,
        isGift,
        recipientName: isGift ? recipientName.trim() : undefined,
        recipientPhone: isGift ? `+234 ${recipientPhone.trim()}` : undefined,
        giftNote: isGift && giftNote.trim() ? giftNote.trim() : undefined,
        streetAddress: streetAddress.trim(),
        landmark: landmark.trim(),
        gatePassNote: gatePassNote.trim() || undefined,
        produceHandlingNote: produceHandlingNote.trim() || undefined,
        substitutionPreference: substitutionPref,
        subtotalKobo: totals.subtotalKobo,
        discountKobo: totals.monthlySavingsKobo,
        deliveryFeeKobo: totals.deliveryFeeKobo,
        totalPaidKobo: totals.grandTotalKobo,
        createdAt: new Date().toISOString(),
        items: orderItems,
        fulfilmentInstances,
      };

      if (
        isSignedIn &&
        activeSavedAddrId === "new" &&
        saveNewAddressToAccount &&
        streetAddress.trim()
      ) {
        addSavedAddress({
          label: `${activeZone.name}, ${streetAddress.trim().slice(0, 24)}`,
          zoneId: activeZone.id,
          streetAddress: streetAddress.trim(),
          landmark: landmark.trim(),
          gatePassNote: gatePassNote.trim(),
          produceHandlingNote: produceHandlingNote.trim(),
          isDefault: savedAddresses.length === 0,
        });
      }

      addOrder(newOrder);
      clearCart();
      setIsVerifyingPayment(false);
      setPaymentSheetOpen(false);
      showToast(
        `Payment verified via ${
          gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"
        }! Order #${orderRef} is scheduled.`
      );
      router.push(`/order-confirmation/${encodeURIComponent(orderRef)}`);
    }, 1100);
  }

  if (!hydrated) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 rounded-3xl bg-white border border-farm-border animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 sm:pt-10 lg:pb-10">
      {/* Top Back Link + 3-Step Interactive Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <Link
          href="/catalogue"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-farm-emerald hover:text-farm-forest"
        >
          <span>&larr; Back to Catalogue</span>
        </Link>

        <nav
          aria-label="Checkout progress"
          className="flex flex-wrap items-center gap-2 lg:gap-3"
        >
          {(
            [
              { num: 1 as const, label: "Delivery Details", href: "#chk-step-delivery" },
              { num: 2 as const, label: "Schedule & Preferences", href: "#chk-step-schedule" },
              { num: 3 as const, label: "Secure Payment", href: "#chk-step-payment" },
            ]
          ).map((step, idx) => (
            <div key={step.num} className="flex items-center gap-2">
              {idx > 0 && <span className="text-farm-slate text-xs">&rsaquo;</span>}
              <a
                href={step.href}
                onClick={() => setActiveStep(step.num)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition-all ${
                  activeStep === step.num
                    ? "bg-farm-forest text-white font-bold"
                    : "bg-white border border-farm-border text-farm-slate font-semibold hover:text-farm-forest"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                    activeStep === step.num
                      ? "bg-farm-turmeric text-farm-deep font-extrabold"
                      : "bg-farm-mist text-farm-forest font-bold"
                  }`}
                >
                  {step.num}
                </span>
                <span>{step.label}</span>
              </a>
            </div>
          ))}
        </nav>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl bg-white border border-farm-border shadow-editorial p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-farm-mist text-farm-emerald mx-auto flex items-center justify-center">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-farm-forest">
            Your Harvest Basket is empty
          </h1>
          <p className="text-sm text-farm-slate max-w-md mx-auto">
            Add at least one curated Nigerian produce box or fresh market pack
            before reserving your Abuja delivery window.
          </p>
          <Link
            href="/catalogue"
            className="inline-flex px-6 py-3 rounded-xl bg-farm-cta text-white font-bold text-sm"
          >
            Browse Curated Boxes &rarr;
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN (lg:col-span-7): DELIVERY DETAILS & SCHEDULE */}
          <div className="lg:col-span-7 space-y-6">
            {/* STEP 1: DELIVERY DETAILS & ABUJA ZONE */}
            <section
              id="chk-step-delivery"
              onFocus={() => setActiveStep(1)}
              className="scroll-mt-24 rounded-3xl bg-white border border-farm-border shadow-editorial p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between gap-3 border-b border-farm-border pb-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-farm-forest text-white font-serif font-bold text-sm flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <h1 className="font-serif text-xl font-semibold text-farm-forest">
                      Delivery Details &amp; Abuja Zone
                    </h1>
                    <p className="text-xs text-farm-slate">
                      Confirm your account details, recipient info, and Abuja
                      drop-off location.
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-farm-mist text-farm-emerald text-xs font-bold shrink-0">
                  Zone Fee: {formatKoboToNaira(activeZone.deliveryFeeKobo)}
                </span>
              </div>

              {/* Signed-In vs. Guest Banner */}
              <div className="p-4 rounded-2xl bg-farm-mist/85 border border-farm-sage/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-farm-forest text-farm-turmeric flex items-center justify-center font-bold text-xs shrink-0">
                    {isSignedIn && user ? user.initials : "G"}
                  </div>
                  <div className="text-xs text-farm-charcoal leading-relaxed">
                    {isSignedIn && user ? (
                      <>
                        <span className="font-bold text-farm-forest block sm:inline">
                          Signed in as {user.fullName}
                        </span>
                        <span className="text-farm-slate"> ({user.email})</span>
                      </>
                    ) : (
                      <>
                        <span className="font-bold text-farm-forest block sm:inline">
                          Checking out as Guest
                        </span>
                        <span className="text-farm-slate">
                          {" "}
                          (an account will be auto-linked to track your weekly
                          deliveries)
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {isSignedIn && user ? (
                  <button
                    type="button"
                    onClick={handleSignOutToGuest}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-emerald hover:border-farm-emerald transition-colors shrink-0"
                  >
                    Switch to Guest Checkout
                  </button>
                ) : (
                  <Link
                    href="/login?redirect=/checkout"
                    className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-emerald hover:border-farm-emerald transition-colors shrink-0"
                  >
                    Sign In
                  </Link>
                )}
              </div>

              {/* Saved Abuja Addresses Bar */}
              {isSignedIn && savedAddresses.length > 0 && (
                <div className="p-4 rounded-2xl bg-farm-cream border border-farm-border space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-farm-forest">
                      Saved Abuja Addresses (1-Click Fill)
                    </span>
                    <span className="text-[11px] text-farm-emerald font-semibold">
                      Verified Zones
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((addr) => {
                      const active = activeSavedAddrId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr.id)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                            active
                              ? "bg-farm-forest text-white shadow-2xs"
                              : "bg-white border border-farm-border text-farm-forest hover:border-farm-sage"
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-farm-turmeric" />}
                          <span>{addr.label}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleNewAddress}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        activeSavedAddrId === "new"
                          ? "bg-farm-forest text-white shadow-2xs"
                          : "bg-white border border-dashed border-farm-sage text-farm-emerald hover:bg-farm-cream"
                      }`}
                    >
                      + New Address
                    </button>
                  </div>
                </div>
              )}

              {/* Buyer Contact Inputs */}
              <div className="space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-farm-forest block">
                  Your Contact &amp; Receipt Details
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="chk-name"
                      className="block text-xs font-bold text-farm-forest mb-1.5"
                    >
                      Full Name *
                    </label>
                    <input
                      id="chk-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      aria-invalid={Boolean(formErrors.fullName)}
                      aria-describedby={
                        formErrors.fullName ? "chk-name-err" : undefined
                      }
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFieldError("fullName");
                      }}
                      placeholder="Enter your full name"
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald ${
                        formErrors.fullName
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                    {formErrors.fullName && (
                      <p
                        id="chk-name-err"
                        role="alert"
                        className="text-xs text-farm-terracotta font-medium mt-1"
                      >
                        {formErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="chk-phone"
                      className="block text-xs font-bold text-farm-forest mb-1.5"
                    >
                      Phone Number *
                    </label>
                    <div
                      className={`flex min-h-[44px] rounded-xl bg-farm-cream border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25 ${
                        formErrors.phone
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    >
                      <span className="px-3 py-2.5 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center shrink-0">
                        +234
                      </span>
                      <input
                        id="chk-phone"
                        type="tel"
                        autoComplete="tel-national"
                        value={phone}
                        aria-invalid={Boolean(formErrors.phone)}
                        aria-describedby={
                          formErrors.phone ? "chk-phone-err" : undefined
                        }
                        onChange={(e) => {
                          setPhone(normalizeNigerianPhone(e.target.value));
                          clearFieldError("phone");
                        }}
                        placeholder="803 555 0194"
                        className="w-full px-3 py-2.5 bg-transparent text-base sm:text-sm text-farm-charcoal focus:outline-none"
                      />
                    </div>
                    {formErrors.phone && (
                      <p
                        id="chk-phone-err"
                        role="alert"
                        className="text-xs text-farm-terracotta font-medium mt-1"
                      >
                        {formErrors.phone}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="chk-email"
                      className="block text-xs font-bold text-farm-forest mb-1.5"
                    >
                      Email Address *
                    </label>
                    <input
                      id="chk-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      aria-invalid={Boolean(formErrors.email)}
                      aria-describedby={
                        formErrors.email ? "chk-email-err" : undefined
                      }
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError("email");
                      }}
                      placeholder="you@example.com"
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald ${
                        formErrors.email
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                    <p className="text-[11px] text-farm-slate mt-1">
                      Used for payment receipts and weekly delivery schedule
                      alerts.
                    </p>
                    {formErrors.email && (
                      <p
                        id="chk-email-err"
                        role="alert"
                        className="text-xs text-farm-terracotta font-medium mt-1"
                      >
                        {formErrors.email}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Gift Recipient Card */}
              <GiftRecipientCard
                isGift={isGift}
                recipientName={recipientName}
                recipientPhone={recipientPhone}
                giftNote={giftNote}
                errors={{
                  recipientName: formErrors.recipientName,
                  recipientPhone: formErrors.recipientPhone,
                }}
                onToggleGift={setIsGift}
                onChange={(field, val) => {
                  if (field === "recipientName") {
                    setRecipientName(val);
                    clearFieldError("recipientName");
                  }
                  if (field === "recipientPhone") {
                    setRecipientPhone(val);
                    clearFieldError("recipientPhone");
                  }
                  if (field === "giftNote") setGiftNote(val);
                }}
              />

              {/* Abuja Delivery Zone Selector */}
              <AbujaZoneSelector
                selectedZoneId={activeZone.id}
                onSelectZone={setSelectedZoneId}
                zones={zones}
              />

              {/* Street Address, Landmark, Gate Code & Handling Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="chk-address"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Street Address &amp; House / Flat Number *
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    autoComplete="street-address"
                    value={streetAddress}
                    aria-invalid={Boolean(formErrors.streetAddress)}
                    aria-describedby={
                      formErrors.streetAddress ? "chk-address-err" : undefined
                    }
                    onChange={(e) => {
                      setStreetAddress(e.target.value);
                      clearFieldError("streetAddress");
                    }}
                    placeholder="House number, street name, estate or apartment"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm focus:border-farm-emerald ${
                      formErrors.streetAddress
                        ? "border-farm-terracotta"
                        : "border-farm-border"
                    }`}
                  />
                  {formErrors.streetAddress && (
                    <p
                      id="chk-address-err"
                      role="alert"
                      className="text-xs text-farm-terracotta font-medium mt-1"
                    >
                      {formErrors.streetAddress}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="chk-landmark"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Nearest Landmark *
                  </label>
                  <input
                    id="chk-landmark"
                    type="text"
                    value={landmark}
                    aria-invalid={Boolean(formErrors.landmark)}
                    aria-describedby={
                      formErrors.landmark ? "chk-landmark-err" : undefined
                    }
                    onChange={(e) => {
                      setLandmark(e.target.value);
                      clearFieldError("landmark");
                    }}
                    placeholder="e.g. Opposite H-Medix Pharmacy"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm focus:border-farm-emerald ${
                      formErrors.landmark
                        ? "border-farm-terracotta"
                        : "border-farm-border"
                    }`}
                  />
                  {formErrors.landmark && (
                    <p
                      id="chk-landmark-err"
                      role="alert"
                      className="text-xs text-farm-terracotta font-medium mt-1"
                    >
                      {formErrors.landmark}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="chk-gate"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Estate Gate Code / Security Pass
                  </label>
                  <input
                    id="chk-gate"
                    type="text"
                    value={gatePassNote}
                    onChange={(e) => setGatePassNote(e.target.value)}
                    placeholder="e.g. Call at main gate for visitor pass"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="chk-note"
                    className="block text-xs font-bold text-farm-forest mb-1.5"
                  >
                    Estate Gate &amp; Produce Handling Instructions (Optional)
                  </label>
                  <textarea
                    id="chk-note"
                    rows={2}
                    value={produceHandlingNote}
                    onChange={(e) => setProduceHandlingNote(e.target.value)}
                    placeholder="e.g. Call at main gate, pack ripe plantains separately from leafy greens"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
                  />
                </div>

                {isSignedIn && activeSavedAddrId === "new" && (
                  <div className="sm:col-span-2">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-farm-forest">
                      <input
                        type="checkbox"
                        checked={saveNewAddressToAccount}
                        onChange={(e) =>
                          setSaveNewAddressToAccount(e.target.checked)
                        }
                        className="w-4 h-4 accent-farm-forest rounded"
                      />
                      <span>
                        Save this Abuja address &amp; gate note to my dashboard
                        for 1-click future checkouts
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </section>

            {/* STEP 2: SCHEDULE & SUBSTITUTION PREFERENCES */}
            <section
              id="chk-step-schedule"
              onFocus={() => setActiveStep(2)}
              className="scroll-mt-24 rounded-3xl bg-white border border-farm-border shadow-editorial p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center gap-3 border-b border-farm-border pb-4">
                <span className="w-8 h-8 rounded-xl bg-farm-forest text-white font-serif font-bold text-sm flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <h2 className="font-serif text-xl font-semibold text-farm-forest">
                    Schedule &amp; Substitution Preferences
                  </h2>
                  <p className="text-xs text-farm-slate">
                    Choose your weekly delivery window and how seasonal swaps
                    should be handled.
                  </p>
                </div>
              </div>

              {/* Slot Conflict / Cut-Off Rollover Recovery Banner */}
              {slotConflictNotice && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-farm-terracottaTint border border-farm-terracotta/35 flex items-start gap-3 text-xs text-farm-terracotta"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">Schedule Notice</p>
                    <p className="leading-relaxed">{slotConflictNotice}</p>
                  </div>
                </div>
              )}

              {/* Delivery Window Picker */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-farm-forest block">
                  Select Weekly Delivery Window *
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {slots.map((slot) => {
                    const isFull = slot.status === "full";
                    const active = activeSlot.id === slot.id && !isFull;
                    const firstDate = getUpcomingCycleDates(slot.dayOfWeek, 1)[0];

                    if (isFull) {
                      return (
                        <div
                          key={slot.id}
                          aria-disabled="true"
                          className="p-4 rounded-2xl bg-farm-cream/70 border border-farm-border opacity-70 flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-farm-slate">
                              {slot.dayLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-farm-terracottaTint text-farm-terracotta text-[10px] font-extrabold">
                              Slot Full
                            </span>
                          </div>
                          <p className="font-serif text-base font-semibold text-farm-slate line-through">
                            {slot.timeWindow}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          setSelectedSlotId(slot.id);
                          setSlotConflictNotice(null);
                          setActiveStep(2);
                        }}
                        className={`p-4 rounded-2xl text-left transition-all flex flex-col justify-between gap-2 ${
                          active
                            ? "bg-farm-mist border-2 border-farm-emerald shadow-2xs"
                            : "bg-farm-cream/50 border border-farm-border hover:border-farm-sage"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`text-xs font-bold uppercase tracking-wider ${
                              active ? "text-farm-emerald" : "text-farm-forest"
                            }`}
                          >
                            {slot.dayLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-farm-emerald border border-farm-border">
                            {slot.slotsLeft} slots left
                          </span>
                        </div>
                        <div>
                          <p className="font-serif text-base font-semibold text-farm-forest">
                            {slot.timeWindow}
                          </p>
                          <p className="text-[11px] text-farm-slate mt-0.5">
                            Starts {firstDate.label}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4-Week Fulfilment Timeline */}
              {isMonthly && <FulfilmentTimeline slot={activeSlot} />}

              {/* 2-Card Substitution Preference Selector */}
              <div className="space-y-3 pt-2 border-t border-farm-border">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-farm-forest block">
                    Seasonal Substitution Preference *
                  </span>
                  <p className="text-xs text-farm-slate mt-0.5">
                    Farm Rich never makes unapproved swaps. Choose your
                    preference if an item fails harvest inspection:
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {SUBSTITUTION_PREFERENCES.map((pref) => {
                    const active = pref.id === substitutionPref;
                    return (
                      <button
                        key={pref.id}
                        type="button"
                        onClick={() => {
                          setSubstitutionPref(pref.id);
                          setActiveStep(2);
                        }}
                        className={`p-4 rounded-2xl text-left border transition-all flex items-start gap-3 ${
                          active
                            ? "bg-farm-mist/80 border-2 border-farm-emerald"
                            : "bg-farm-cream/50 border-farm-border hover:border-farm-sage"
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full mt-0.5 flex items-center justify-center shrink-0 ${
                            active
                              ? "bg-farm-forest text-white"
                              : "border border-farm-border bg-white"
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </span>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-farm-forest leading-snug">
                            {pref.title}
                          </p>
                          <p className="text-[11px] text-farm-slate mt-1 leading-relaxed">
                            {pref.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (lg:col-span-5): STICKY ORDER SUMMARY & STEP 3 PAYMENT */}
          <aside
            id="chk-step-payment"
            onFocus={() => setActiveStep(3)}
            className="scroll-mt-24 lg:col-span-5 lg:sticky lg:top-24 space-y-5"
          >
            <div className="rounded-3xl bg-white border border-farm-border shadow-editorial overflow-hidden">
              {/* Summary Header & Plan Switcher */}
              <div className="bg-farm-hero text-white px-6 py-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold">
                    Order Summary
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-bold text-farm-turmeric">
                    {totals.totalQuantity} Item
                    {totals.totalQuantity === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/10 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setPlanType("FOUR_WEEK_MONTHLY")}
                    className={`py-2 px-2.5 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 ${
                      isMonthly
                        ? "bg-farm-cream text-farm-forest font-bold shadow-xs"
                        : "text-farm-cream hover:bg-white/10 font-semibold"
                    }`}
                  >
                    <span>4-Week Plan</span>
                    <span className="px-1.5 py-0.5 rounded bg-farm-turmeric text-farm-deep text-[10px] font-extrabold">
                      -8%
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanType("ONE_TIME_WEEKLY")}
                    className={`py-2 px-2.5 rounded-lg text-xs transition-all ${
                      !isMonthly
                        ? "bg-farm-cream text-farm-forest font-bold shadow-xs"
                        : "text-farm-cream hover:bg-white/10 font-semibold"
                    }`}
                  >
                    1-Week One-Time
                  </button>
                </div>
              </div>

              {/* Summary Body */}
              <div className="p-6 space-y-5">
                {/* Itemized Boxes & Add-Ons */}
                <div className="space-y-3">
                  {items.map((entry) => {
                    const lineKobo = computeEntryTotalKobo(entry, planType);

                    if (entry.type === "box") {
                      const boxMeta = boxes.find((b) => b.id === entry.refId);
                      const isOpen = expandedBoxUid === entry.uid;

                      return (
                        <div
                          key={entry.uid}
                          className="p-4 rounded-2xl bg-farm-cream border border-farm-border space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-farm-mist text-farm-forest mb-1">
                                {isMonthly
                                  ? "4-Week Subscription Box"
                                  : "1-Week Single Box"}
                              </span>
                              <h3 className="font-serif text-base font-semibold text-farm-forest leading-snug">
                                {entry.qty}x {entry.name}
                              </h3>
                            </div>
                            <span className="font-bold text-sm text-farm-forest shrink-0">
                              {formatKoboToNaira(lineKobo)}
                            </span>
                          </div>

                          {entry.addons.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="text-[11px] text-farm-slate">
                                <span className="font-bold text-farm-forest">
                                  Attached Add-Ons:
                                </span>{" "}
                                {entry.addons.map((a) => a.name).join(", ")}
                              </div>
                              {isMonthly && (
                                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white border border-farm-border">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateItemFrequency(entry.uid, "ONCE")
                                    }
                                    className={`py-1 px-2 rounded-lg text-[10px] font-bold transition-colors ${
                                      entry.addonFrequency === "ONCE"
                                        ? "bg-farm-forest text-white"
                                        : "text-farm-slate hover:text-farm-forest"
                                    }`}
                                  >
                                    Add-Ons: Wk 1 (1x)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateItemFrequency(
                                        entry.uid,
                                        "ALL_FOUR_WEEKS"
                                      )
                                    }
                                    className={`py-1 px-2 rounded-lg text-[10px] font-bold transition-colors ${
                                      entry.addonFrequency === "ALL_FOUR_WEEKS"
                                        ? "bg-farm-forest text-white"
                                        : "text-farm-slate hover:text-farm-forest"
                                    }`}
                                  >
                                    Add-Ons: 4 Wks (4x)
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-farm-border/70">
                            <div className="inline-flex items-center rounded-xl bg-white border border-farm-border">
                              <button
                                type="button"
                                onClick={() => updateItemQty(entry.uid, -1)}
                                aria-label={`Decrease quantity of ${entry.name}`}
                                className="w-7 h-7 flex items-center justify-center text-farm-forest hover:bg-farm-mist rounded-l-xl"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 text-xs font-bold tabular-nums">
                                {entry.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateItemQty(entry.uid, 1)}
                                aria-label={`Increase quantity of ${entry.name}`}
                                className="w-7 h-7 flex items-center justify-center text-farm-forest hover:bg-farm-mist rounded-r-xl"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(entry.uid)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-farm-terracotta hover:underline"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>

                          {boxMeta && (
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBoxUid(isOpen ? null : entry.uid)
                                }
                                className="text-xs font-bold text-farm-emerald hover:text-farm-forest underline"
                              >
                                {isOpen
                                  ? "Hide Box Contents"
                                  : `View Box Contents (${boxMeta.contents.length} items)`}
                              </button>
                              {isOpen && (
                                <ul className="mt-2 pt-2 border-t border-farm-border/70 space-y-1 text-xs text-farm-charcoal">
                                  {boxMeta.contents.map((line) => (
                                    <li
                                      key={line}
                                      className="flex items-start gap-1.5"
                                    >
                                      <Check
                                        aria-hidden="true"
                                        className="w-3.5 h-3.5 text-farm-emerald shrink-0 mt-0.5"
                                      />
                                      <span>{line}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={entry.uid}
                        className="p-3.5 rounded-2xl bg-farm-cream/70 border border-farm-border space-y-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-farm-emerald block">
                              Produce Pack &bull;{" "}
                              {isMonthly &&
                              entry.addonFrequency === "ALL_FOUR_WEEKS"
                                ? "All 4 Weeks (4x)"
                                : "Week 1 (1x)"}
                            </span>
                            <span className="font-bold text-farm-charcoal">
                              {entry.qty}x {entry.name}
                            </span>
                          </div>
                          <span className="font-bold text-farm-forest shrink-0">
                            {formatKoboToNaira(lineKobo)}
                          </span>
                        </div>

                        {isMonthly && (
                          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white border border-farm-border">
                            <button
                              type="button"
                              onClick={() =>
                                updateItemFrequency(entry.uid, "ONCE")
                              }
                              className={`py-1 px-2 rounded-lg text-[10px] font-bold transition-colors ${
                                entry.addonFrequency === "ONCE"
                                  ? "bg-farm-forest text-white"
                                  : "text-farm-slate hover:text-farm-forest"
                              }`}
                            >
                              Week 1 (1x)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateItemFrequency(
                                  entry.uid,
                                  "ALL_FOUR_WEEKS"
                                )
                              }
                              className={`py-1 px-2 rounded-lg text-[10px] font-bold transition-colors ${
                                entry.addonFrequency === "ALL_FOUR_WEEKS"
                                  ? "bg-farm-forest text-white"
                                  : "text-farm-slate hover:text-farm-forest"
                              }`}
                            >
                              All 4 Wks (4x)
                            </button>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1.5 border-t border-farm-border/60">
                          <div className="inline-flex items-center rounded-xl bg-white border border-farm-border">
                            <button
                              type="button"
                              onClick={() => updateItemQty(entry.uid, -1)}
                              aria-label={`Decrease quantity of ${entry.name}`}
                              className="w-7 h-7 flex items-center justify-center text-farm-forest hover:bg-farm-mist rounded-l-xl"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold tabular-nums">
                              {entry.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(entry.uid, 1)}
                              aria-label={`Increase quantity of ${entry.name}`}
                              className="w-7 h-7 flex items-center justify-center text-farm-forest hover:bg-farm-mist rounded-r-xl"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(entry.uid)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-farm-terracotta hover:underline"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Transparent Cost Breakdown */}
                <div className="pt-4 border-t border-farm-border space-y-2 text-xs sm:text-sm">
                  <div className="flex justify-between text-farm-slate">
                    <span>
                      Basket Subtotal ({totals.weeksCount} Week
                      {totals.weeksCount > 1 ? "s" : ""})
                    </span>
                    <span className="font-semibold text-farm-charcoal">
                      {formatKoboToNaira(totals.subtotalKobo)}
                    </span>
                  </div>

                  <div className="flex justify-between text-farm-slate">
                    <span>
                      Abuja Delivery ({activeZone.name} &bull;{" "}
                      {totals.weeksCount} drop
                      {totals.weeksCount > 1 ? "s" : ""})
                    </span>
                    <span className="font-semibold text-farm-charcoal">
                      {formatKoboToNaira(totals.deliveryFeeKobo)}
                    </span>
                  </div>

                  {isMonthly && totals.monthlySavingsKobo > 0 && (
                    <div className="flex justify-between text-farm-emerald font-semibold">
                      <span>Monthly Plan Savings (-8% included)</span>
                      <span>-{formatKoboToNaira(totals.monthlySavingsKobo)}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-farm-border flex items-baseline justify-between">
                    <div>
                      <span className="text-base font-bold text-farm-forest block">
                        Grand Total
                      </span>
                      <span className="text-[11px] text-farm-slate">
                        {isMonthly
                          ? "Upfront for 4 scheduled deliveries"
                          : "One-time scheduled delivery payment"}
                      </span>
                    </div>
                    <span className="font-serif text-3xl font-bold text-farm-forest">
                      {formatKoboToNaira(totals.grandTotalKobo)}
                    </span>
                  </div>
                </div>

                {/* Step 3: Payment Gateway Selector */}
                <div className="pt-3 border-t border-farm-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-farm-forest flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-md bg-farm-forest text-white text-[11px] font-bold inline-flex items-center justify-center">
                        3
                      </span>
                      Payment Method
                    </span>
                    <span className="text-[11px] text-farm-emerald font-semibold inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      SSL Secured
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          id: "PAYSTACK" as const,
                          name: "Paystack",
                          badges: ["Card", "Transfer", "USSD"],
                        },
                        {
                          id: "FLUTTERWAVE" as const,
                          name: "Flutterwave",
                          badges: ["Card", "Bank", "USSD"],
                        },
                      ]
                    ).map((gw) => {
                      const active = gateway === gw.id;
                      return (
                        <button
                          key={gw.id}
                          type="button"
                          onClick={() => {
                            setGateway(gw.id);
                            setActiveStep(3);
                          }}
                          className={`p-3 rounded-2xl text-left transition-all space-y-2 ${
                            active
                              ? "border-2 border-farm-emerald bg-farm-mist/75"
                              : "border border-farm-border bg-farm-cream/50 hover:border-farm-sage"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-serif text-base font-bold text-farm-forest">
                              {gw.name}
                            </span>
                            <span
                              className={`w-4 h-4 rounded-full flex items-center justify-center ${
                                active
                                  ? "bg-farm-forest text-white"
                                  : "border border-farm-border bg-white"
                              }`}
                            >
                              {active && <Check className="w-2.5 h-2.5" />}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {gw.badges.map((tag) => (
                              <span
                                key={tag}
                                className="px-1.5 py-0.5 rounded bg-white border border-farm-border text-[10px] font-semibold text-farm-slate"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Policy Checkbox + Inline Drawer */}
                  <div className="rounded-2xl bg-farm-cream border border-farm-border p-3.5 space-y-2.5">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        id="chk-policy-checkbox"
                        type="checkbox"
                        checked={acceptedPolicy}
                        onChange={(e) => setAcceptedPolicy(e.target.checked)}
                        className="w-4 h-4 mt-0.5 shrink-0 accent-farm-forest"
                      />
                      <span className="text-[11px] text-farm-charcoal leading-relaxed">
                        I agree to the{" "}
                        <strong>Thursday 6:00 PM WAT weekly cut-off</strong> and
                        cancellation policy for scheduled produce deliveries.
                      </span>
                    </label>

                    <div className="pl-6">
                      <button
                        type="button"
                        onClick={() => setPolicyDrawerOpen((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-farm-emerald hover:text-farm-forest"
                      >
                        <span>View Cut-Off &amp; Refund Rules</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            policyDrawerOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {policyDrawerOpen && (
                        <div className="mt-2.5 p-3 rounded-xl bg-white border border-farm-border/90 text-[11px] text-farm-slate space-y-1.5 leading-relaxed">
                          <p>
                            <strong className="text-farm-forest">
                              Weekly Cut-Off Deadline:
                            </strong>{" "}
                            Orders close every{" "}
                            <strong>Thursday at 6:00 PM WAT</strong> so our team
                            can procure fresh produce directly against confirmed
                            demand.
                          </p>
                          <p>
                            <strong className="text-farm-forest">
                              Free Changes Before Cut-Off:
                            </strong>{" "}
                            You may pause, skip, or update your Abuja delivery
                            slot or address at zero charge any time before
                            Thursday 6:00 PM WAT.
                          </p>
                          <p>
                            <strong className="text-farm-forest">
                              Cancellations &amp; Refunds:
                            </strong>{" "}
                            Once Thursday 6:00 PM WAT passes, farm procurement
                            begins for that cycle and cannot be cancelled.
                            Unfulfilled future subscription weeks remain
                            eligible for refund upon request.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Primary Pay CTA */}
                  <button
                    type="button"
                    disabled={!acceptedPolicy}
                    onClick={handleOpenPaymentSheet}
                    className="w-full py-4 px-5 rounded-2xl bg-farm-cta text-white font-bold text-sm sm:text-base shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                  >
                    Pay {formatKoboToNaira(totals.grandTotalKobo)} with{" "}
                    {gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"}
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Sticky Checkout Summary Bar */}
      {items.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-farm-border px-4 py-3 shadow-2xl">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-farm-emerald block">
                {isMonthly
                  ? `4-Week Plan • ${activeZone.name}`
                  : `1-Week Drop • ${activeZone.name}`}
              </span>
              <span className="font-serif text-xl font-bold text-farm-forest leading-none">
                {formatKoboToNaira(totals.grandTotalKobo)}
              </span>
            </div>
            <button
              type="button"
              disabled={!acceptedPolicy}
              onClick={handleOpenPaymentSheet}
              className="px-5 py-3 rounded-xl bg-farm-cta text-white font-bold text-xs shadow-md shrink-0 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              Pay with {gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"}
            </button>
          </div>
        </div>
      )}

      <PaymentSheet
        isOpen={paymentSheetOpen}
        gateway={gateway}
        customerEmail={email || "customer@farmrichabuja.ng"}
        amountKobo={totals.grandTotalKobo}
        isVerifying={isVerifyingPayment}
        onClose={() => setPaymentSheetOpen(false)}
        onConfirmPayment={handleConfirmPayment}
      />
    </div>
  );
}
