"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Flag,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import {
  formatKoboToNaira,
  formatNairaInput,
  parseNairaInputToKobo,
} from "@/lib/format";
import { useModalLock } from "@/lib/useModalLock";
import {
  useAdminStore,
  type PaymentRecord,
  type PaymentTxStatus,
} from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

type PaymentFilterTab =
  | "ALL"
  | "CONFIRMED"
  | "PENDING_VERIFICATION"
  | "ISSUES"
  | "REFUNDED";

type DrawerActionMode =
  | null
  | "CONFIRM"
  | "RESOLVE"
  | "FLAG"
  | "PARTIAL_REFUND";

type ActionErrorField =
  | "confirmCheck"
  | "resolveNote"
  | "flagSummary"
  | "refundAmount"
  | "refundReason";

interface FieldErrorState {
  field: ActionErrorField;
  message: string;
}

interface EnrichedPayment extends PaymentRecord {
  refundedKobo: number;
  netKobo: number;
  hasLinkedOrder: boolean;
}

function formatPaymentStatus(status: PaymentTxStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "Confirmed";
    case "PENDING_VERIFICATION":
      return "Pending confirmation";
    case "DISPUTED":
      return "Issue / Disputed";
    case "FAILED":
      return "Failed";
    case "REFUNDED":
      return "Refunded";
    default:
      return status;
  }
}

function getStatusPillClass(status: PaymentTxStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-farm-mist text-farm-emerald";
    case "PENDING_VERIFICATION":
      return "bg-farm-turmeric/25 text-farm-deep";
    case "DISPUTED":
      return "bg-farm-terracottaTint text-farm-terracotta";
    case "FAILED":
      return "bg-farm-terracotta text-white";
    case "REFUNDED":
      return "bg-farm-cream text-farm-slate border border-farm-border";
    default:
      return "bg-farm-cream text-farm-slate";
  }
}

function PaymentStatusBadge({ status }: { status: PaymentTxStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${getStatusPillClass(
        status
      )}`}
    >
      {status === "CONFIRMED" && (
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      {status === "PENDING_VERIFICATION" && (
        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      {status === "DISPUTED" && (
        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      {status === "FAILED" && (
        <XCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      {status === "REFUNDED" && (
        <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      <span>{formatPaymentStatus(status)}</span>
    </span>
  );
}

function needsStaffAction(status: PaymentTxStatus): boolean {
  return (
    status === "PENDING_VERIFICATION" ||
    status === "DISPUTED" ||
    status === "FAILED"
  );
}

function formatWatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-NG", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(d);
}

function AdminPaymentsContent() {
  const searchParams = useSearchParams();
  const deepLinkRef = searchParams.get("ref");

  const opsOrders = useAdminStore((s) => s.opsOrders);
  const refundLogs = useAdminStore((s) => s.refundLogs);
  const paymentExceptions = useAdminStore((s) => s.paymentExceptions);
  const paymentOverrides = useAdminStore((s) => s.paymentOverrides);
  const confirmPaymentTransaction = useAdminStore(
    (s) => s.confirmPaymentTransaction
  );
  const flagPaymentIssue = useAdminStore((s) => s.flagPaymentIssue);
  const resolvePaymentIssue = useAdminStore((s) => s.resolvePaymentIssue);
  const logPartialRefund = useAdminStore((s) => s.logPartialRefund);

  const customerOrders = useAuthStore((s) => s.orders);
  const showToast = useCartStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<PaymentFilterTab>("ALL");
  const [search, setSearch] = useState("");
  const [gatewayFilter, setGatewayFilter] = useState<
    "ALL" | "PAYSTACK" | "FLUTTERWAVE"
  >("ALL");

  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<DrawerActionMode>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  // Action form inputs inside drawer
  const [confirmVerifiedCheck, setConfirmVerifiedCheck] = useState(false);
  const [confirmNote, setConfirmNote] = useState("");
  const [flagStatus, setFlagStatus] = useState<"DISPUTED" | "FAILED">(
    "DISPUTED"
  );
  const [flagSummary, setFlagSummary] = useState("");
  const [resolveOutcome, setResolveOutcome] = useState<
    "CONFIRMED" | "REFUNDED"
  >("CONFIRMED");
  const [resolveNote, setResolveNote] = useState("");
  const [refundAmountNaira, setRefundAmountNaira] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [fieldError, setFieldError] = useState<FieldErrorState | null>(null);

  const drawerRef = useRef<HTMLDivElement>(null);

  const hasUnsavedDraft =
    actionMode !== null &&
    (confirmVerifiedCheck ||
      confirmNote.trim().length > 0 ||
      flagSummary.trim().length > 0 ||
      resolveNote.trim().length > 0 ||
      refundAmountNaira.trim().length > 0 ||
      refundReason.trim().length > 0);

  function closeDrawerImmediately() {
    setSelectedRef(null);
    setActionMode(null);
    setFieldError(null);
    setConfirmDiscardOpen(false);
  }

  function requestCloseDrawer() {
    if (hasUnsavedDraft) {
      setConfirmDiscardOpen(true);
      return;
    }
    closeDrawerImmediately();
  }

  useModalLock({
    isOpen: Boolean(selectedRef),
    onClose: requestCloseDrawer,
    containerRef: drawerRef,
  });

  // Move keyboard focus into the first control when opening an inline drawer form
  useEffect(() => {
    if (!actionMode) return;
    const targetId =
      actionMode === "CONFIRM"
        ? "confirm-verified-checkbox"
        : actionMode === "RESOLVE"
          ? "resolve-outcome"
          : actionMode === "FLAG"
            ? "flag-status"
            : "tx-refund-naira";
    const raf = requestAnimationFrame(() => {
      document.getElementById(targetId)?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [actionMode]);

  // Refund totals by orderRef
  const refundsByRef = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of refundLogs) {
      map[r.orderRef] = (map[r.orderRef] || 0) + r.amountKobo;
    }
    return map;
  }, [refundLogs]);

  // Build unified payment ledger from storefront orders + ops orders + payment exception records
  const allTransactions = useMemo<EnrichedPayment[]>(() => {
    const orderMap = new Map<string, PaymentRecord>();
    const combinedOrders = [...customerOrders, ...opsOrders];

    for (const ord of combinedOrders) {
      const override = paymentOverrides[ord.orderRef];
      const baseStatus: PaymentTxStatus =
        ord.status === "PAID"
          ? "CONFIRMED"
          : ord.status === "REFUNDED"
            ? "REFUNDED"
            : ord.status === "CANCELLED"
              ? "FAILED"
              : "PENDING_VERIFICATION";

      const effectiveStatus = override?.status || baseStatus;
      const baseAudit = [
        {
          id: `aud-ord-${ord.id}`,
          action:
            ord.status === "PAID"
              ? "Payment Verified & Settled"
              : "Order Checkout Logged",
          note: `${ord.gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"} reference ${ord.gatewayRef} linked to ${ord.zoneName} order.`,
          actor:
            ord.gateway === "PAYSTACK"
              ? "Paystack Auto-Verify"
              : "Flutterwave Auto-Verify",
          createdAt: ord.createdAt,
        },
      ];

      orderMap.set(ord.orderRef, {
        id: `tx-${ord.id}`,
        orderId: ord.id,
        orderRef: ord.orderRef,
        gateway: ord.gateway,
        gatewayRef: ord.gatewayRef,
        channel: ord.gateway === "PAYSTACK" ? "Card" : "Bank Transfer",
        customerName: ord.buyerName,
        customerEmail: ord.buyerEmail,
        customerPhone: ord.buyerPhone,
        zoneName: ord.zoneName,
        amountKobo: ord.totalPaidKobo,
        status: effectiveStatus,
        webhookVerified:
          override?.webhookVerified !== undefined
            ? override.webhookVerified
            : ord.status === "PAID",
        issueSummary: override?.issueSummary,
        resolutionNote: override?.resolutionNote,
        createdAt: ord.createdAt,
        auditTrail: [...(override?.auditTrail || []), ...baseAudit],
      });
    }

    for (const exc of paymentExceptions) {
      if (!orderMap.has(exc.orderRef)) {
        orderMap.set(exc.orderRef, exc);
      }
    }

    const enriched: EnrichedPayment[] = Array.from(orderMap.values()).map(
      (tx) => {
        const loggedPartialKobo = refundsByRef[tx.orderRef] || 0;
        const effectiveRefunded =
          tx.status === "REFUNDED"
            ? tx.amountKobo
            : Math.min(tx.amountKobo, loggedPartialKobo);
        const netKobo =
          tx.status === "CONFIRMED"
            ? Math.max(0, tx.amountKobo - effectiveRefunded)
            : 0;
        return {
          ...tx,
          refundedKobo: effectiveRefunded,
          netKobo,
          hasLinkedOrder: Boolean(tx.orderId),
        };
      }
    );

    return enriched.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [
    customerOrders,
    opsOrders,
    paymentExceptions,
    paymentOverrides,
    refundsByRef,
  ]);

  // Support deep linking via /admin/payments?ref=FR-2026-9402
  useEffect(() => {
    if (!deepLinkRef) return;
    const match = allTransactions.find(
      (tx) => tx.orderRef.toLowerCase() === deepLinkRef.toLowerCase()
    );
    if (match) {
      setSelectedRef(match.orderRef);
    }
  }, [deepLinkRef, allTransactions]);

  const metrics = useMemo(() => {
    let grossConfirmedKobo = 0;
    let netInflowKobo = 0;
    let confirmedCount = 0;
    let pendingKobo = 0;
    let pendingCount = 0;
    let issuesKobo = 0;
    let issuesCount = 0;
    let refundedCount = 0;
    let totalRefundedKobo = 0;
    let paystackKobo = 0;
    let paystackCount = 0;
    let flutterwaveKobo = 0;
    let flutterwaveCount = 0;

    for (const tx of allTransactions) {
      totalRefundedKobo += tx.refundedKobo;

      if (tx.status === "CONFIRMED") {
        grossConfirmedKobo += tx.amountKobo;
        netInflowKobo += tx.netKobo;
        confirmedCount += 1;
        if (tx.gateway === "PAYSTACK") {
          paystackKobo += tx.netKobo;
          paystackCount += 1;
        } else {
          flutterwaveKobo += tx.netKobo;
          flutterwaveCount += 1;
        }
      } else if (tx.status === "PENDING_VERIFICATION") {
        pendingKobo += tx.amountKobo;
        pendingCount += 1;
      } else if (tx.status === "DISPUTED" || tx.status === "FAILED") {
        issuesKobo += tx.amountKobo;
        issuesCount += 1;
      }

      if (tx.status === "REFUNDED" || tx.refundedKobo > 0) {
        refundedCount += 1;
      }
    }

    return {
      grossConfirmedKobo,
      netInflowKobo,
      confirmedCount,
      pendingKobo,
      pendingCount,
      issuesKobo,
      issuesCount,
      refundedCount,
      totalRefundedKobo,
      paystackKobo,
      paystackCount,
      flutterwaveKobo,
      flutterwaveCount,
    };
  }, [allTransactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTransactions.filter((tx) => {
      if (activeTab === "CONFIRMED" && tx.status !== "CONFIRMED") return false;
      if (
        activeTab === "PENDING_VERIFICATION" &&
        tx.status !== "PENDING_VERIFICATION"
      ) {
        return false;
      }
      if (
        activeTab === "ISSUES" &&
        tx.status !== "DISPUTED" &&
        tx.status !== "FAILED"
      ) {
        return false;
      }
      if (
        activeTab === "REFUNDED" &&
        tx.status !== "REFUNDED" &&
        tx.refundedKobo === 0
      ) {
        return false;
      }
      if (gatewayFilter !== "ALL" && tx.gateway !== gatewayFilter) return false;
      if (!q) return true;
      return [
        tx.orderRef,
        tx.gatewayRef,
        tx.customerName,
        tx.customerEmail,
        tx.customerPhone,
        tx.zoneName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [allTransactions, activeTab, gatewayFilter, search]);

  const activeTx =
    allTransactions.find((tx) => tx.orderRef === selectedRef) || null;

  function openDrawer(orderRef: string) {
    setSelectedRef(orderRef);
    setActionMode(null);
    setFieldError(null);
    setConfirmDiscardOpen(false);
    setCopiedRef(false);
    setConfirmVerifiedCheck(false);
    setConfirmNote("");
    setFlagSummary("");
    setFlagStatus("DISPUTED");
    setResolveNote("");
    setResolveOutcome("CONFIRMED");
    setRefundAmountNaira("");
    setRefundReason("");
  }

  function openActionForm(mode: Exclude<DrawerActionMode, null>) {
    setFieldError(null);
    setConfirmDiscardOpen(false);
    setConfirmVerifiedCheck(false);
    setActionMode(mode);
  }

  function cancelActionForm() {
    setActionMode(null);
    setFieldError(null);
    setConfirmDiscardOpen(false);
    setConfirmVerifiedCheck(false);
    setConfirmNote("");
    setFlagSummary("");
    setResolveNote("");
    setRefundAmountNaira("");
    setRefundReason("");
  }

  function resetFilters() {
    setActiveTab("ALL");
    setGatewayFilter("ALL");
    setSearch("");
  }

  function handleCopyRef(refText: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(refText).catch(() => {});
    }
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
    showToast(`Reference ${refText} copied.`);
  }

  function handleConfirmPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    if (!confirmVerifiedCheck) {
      setFieldError({
        field: "confirmCheck",
        message: `Tick the verification box after checking your ${
          activeTx.gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"
        } dashboard.`,
      });
      document.getElementById("confirm-verified-checkbox")?.focus();
      return;
    }
    confirmPaymentTransaction({
      orderRef: activeTx.orderRef,
      note: confirmNote,
    });
    showToast(`Payment confirmed for #${activeTx.orderRef}.`);
    cancelActionForm();
  }

  function handleFlagIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    if (flagSummary.trim().length < 5) {
      setFieldError({
        field: "flagSummary",
        message: "Describe the payment issue (at least 5 characters).",
      });
      document.getElementById("flag-summary")?.focus();
      return;
    }
    flagPaymentIssue({
      orderRef: activeTx.orderRef,
      issueSummary: flagSummary,
      status: flagStatus,
    });
    showToast(`Issue logged on #${activeTx.orderRef}.`);
    cancelActionForm();
  }

  function handleResolveIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    if (resolveNote.trim().length < 5) {
      setFieldError({
        field: "resolveNote",
        message: "Add a brief resolution note (at least 5 characters).",
      });
      document.getElementById("resolve-note")?.focus();
      return;
    }
    resolvePaymentIssue({
      orderRef: activeTx.orderRef,
      resolutionNote: resolveNote,
      nextStatus: resolveOutcome,
    });
    showToast(
      `Issue resolved on #${activeTx.orderRef} (${formatPaymentStatus(resolveOutcome)}).`
    );
    cancelActionForm();
  }

  function handleLogPartialRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    const kobo = parseNairaInputToKobo(refundAmountNaira);
    const remainingKobo = Math.max(
      0,
      activeTx.amountKobo - activeTx.refundedKobo
    );
    if (kobo <= 0 || kobo > remainingKobo) {
      setFieldError({
        field: "refundAmount",
        message: `Enter a refund amount between ₦1 and ${formatKoboToNaira(remainingKobo)}.`,
      });
      document.getElementById("tx-refund-naira")?.focus();
      return;
    }
    if (refundReason.trim().length < 4) {
      setFieldError({
        field: "refundReason",
        message: "Enter the reason for this partial refund.",
      });
      document.getElementById("tx-refund-reason")?.focus();
      return;
    }
    logPartialRefund({
      orderId: activeTx.orderId || activeTx.id,
      orderRef: activeTx.orderRef,
      amountKobo: kobo,
      reason: refundReason,
    });
    showToast(
      `Partial refund of ${formatKoboToNaira(kobo)} logged for #${activeTx.orderRef}.`
    );
    cancelActionForm();
  }

  function handleExportCsv() {
    const header = [
      "Order Ref",
      "Gateway",
      "Gateway Ref",
      "Channel",
      "Customer",
      "Zone",
      "Gross (NGN)",
      "Refunded (NGN)",
      "Net Settled (NGN)",
      "Status",
      "Gateway Verified",
      "Created At (WAT)",
    ];
    const rows = filteredTransactions.map((tx) => [
      tx.orderRef,
      tx.gateway,
      tx.gatewayRef,
      tx.channel,
      `"${tx.customerName.replace(/"/g, '""')}"`,
      `"${tx.zoneName.replace(/"/g, '""')}"`,
      (tx.amountKobo / 100).toFixed(2),
      (tx.refundedKobo / 100).toFixed(2),
      (tx.netKobo / 100).toFixed(2),
      tx.status,
      tx.webhookVerified ? "YES" : "NO",
      `"${formatWatTimestamp(tx.createdAt)}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `farm-rich-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Payments CSV exported.");
  }

  const totalGatewayInflow = metrics.paystackKobo + metrics.flutterwaveKobo;
  const paystackShare =
    totalGatewayInflow > 0
      ? Math.round((metrics.paystackKobo / totalGatewayInflow) * 100)
      : 0;
  const flutterwaveShare = totalGatewayInflow > 0 ? 100 - paystackShare : 0;

  const hasActiveFilters =
    activeTab !== "ALL" || gatewayFilter !== "ALL" || search.trim().length > 0;

  const remainingRefundableKobo = activeTx
    ? Math.max(0, activeTx.amountKobo - activeTx.refundedKobo)
    : 0;

  return (
    <div className="space-y-6">
      {/* Unified Editorial Cash-Inflow Statement */}
      <section
        aria-label="Cash inflow statement"
        className="rounded-2xl overflow-hidden border border-farm-border bg-white"
      >
        {/* Deep-Forest Focal Inflow Band */}
        <div className="bg-farm-deep text-farm-cream p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-farm-cream/75">
                Confirmed cash inflow (net of refunds)
              </p>
              <p className="font-serif text-3xl sm:text-4xl font-bold text-white tabular-nums tracking-tight leading-none">
                {formatKoboToNaira(metrics.netInflowKobo)}
              </p>
              <p className="text-xs text-farm-cream/75 pt-0.5">
                {metrics.confirmedCount} confirmed payment
                {metrics.confirmedCount === 1 ? "" : "s"} (Gross{" "}
                <span className="text-white font-semibold tabular-nums">
                  {formatKoboToNaira(metrics.grossConfirmedKobo)}
                </span>
                )
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15 hover:bg-white/15 text-xs font-bold text-white self-start shrink-0 transition-colors cursor-pointer"
            >
              <Download
                className="w-4 h-4 text-farm-turmeric"
                aria-hidden="true"
              />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Integrated Paystack vs Flutterwave Settlement Split */}
          <div className="pt-4 border-t border-white/10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full bg-farm-turmeric shrink-0"
                />
                <span className="font-medium text-farm-cream/80">
                  Paystack:
                </span>
                <span className="font-bold text-white tabular-nums">
                  {formatKoboToNaira(metrics.paystackKobo)}
                </span>
                <span className="text-farm-cream/70 tabular-nums">
                  ({metrics.paystackCount} payment
                  {metrics.paystackCount === 1 ? "" : "s"}
                  {totalGatewayInflow > 0 ? `, ${paystackShare}%` : ""})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full bg-farm-sage shrink-0"
                />
                <span className="font-medium text-farm-cream/80">
                  Flutterwave:
                </span>
                <span className="font-bold text-white tabular-nums">
                  {formatKoboToNaira(metrics.flutterwaveKobo)}
                </span>
                <span className="text-farm-cream/70 tabular-nums">
                  ({metrics.flutterwaveCount} payment
                  {metrics.flutterwaveCount === 1 ? "" : "s"}
                  {totalGatewayInflow > 0 ? `, ${flutterwaveShare}%` : ""})
                </span>
              </div>
            </div>

            <div
              role="img"
              className={`h-2 w-full rounded-full overflow-hidden flex ${
                totalGatewayInflow > 0 ? "bg-farm-sage/75" : "bg-white/15"
              }`}
              aria-label={
                totalGatewayInflow > 0
                  ? `Gateway split: Paystack ${paystackShare} percent, Flutterwave ${flutterwaveShare} percent`
                  : "No confirmed gateway inflow recorded yet"
              }
            >
              {totalGatewayInflow > 0 && (
                <div
                  className="h-full bg-farm-turmeric transition-all duration-300"
                  style={{ width: `${paystackShare}%` }}
                />
              )}
            </div>
          </div>
        </div>

        {/* 3-Column Secondary Triage Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 bg-farm-border gap-px border-t border-farm-border">
          <button
            type="button"
            onClick={() => setActiveTab("PENDING_VERIFICATION")}
            aria-label={`Filter pending confirmation payments (${metrics.pendingCount})`}
            className={`bg-white p-4 sm:px-5 text-left transition-colors cursor-pointer hover:bg-farm-cream/60 ${
              activeTab === "PENDING_VERIFICATION" ? "bg-farm-cream/75" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-farm-slate flex items-center gap-1.5">
                <Clock
                  className="w-3.5 h-3.5 text-farm-turmeric shrink-0"
                  aria-hidden="true"
                />
                <span>Pending confirmation</span>
              </span>
              {metrics.pendingCount > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-farm-emerald">
                  <span>Review</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
            <p className="font-serif text-xl font-bold text-farm-forest tabular-nums mt-1">
              {formatKoboToNaira(metrics.pendingKobo)}
            </p>
            <p className="text-[11px] text-farm-slate mt-0.5">
              {metrics.pendingCount} transfer
              {metrics.pendingCount === 1 ? "" : "s"} awaiting confirmation
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ISSUES")}
            aria-label={`Filter payment issues and failures (${metrics.issuesCount})`}
            className={`bg-white p-4 sm:px-5 text-left transition-colors cursor-pointer hover:bg-farm-cream/60 ${
              activeTab === "ISSUES" ? "bg-farm-cream/75" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-farm-slate flex items-center gap-1.5">
                <AlertTriangle
                  className={`w-3.5 h-3.5 shrink-0 ${
                    metrics.issuesCount > 0
                      ? "text-farm-terracotta"
                      : "text-farm-emerald"
                  }`}
                  aria-hidden="true"
                />
                <span>Issues &amp; failed</span>
              </span>
              {metrics.issuesCount > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-farm-terracotta">
                  <span>Resolve</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
            <p
              className={`font-serif text-xl font-bold tabular-nums mt-1 ${
                metrics.issuesCount > 0
                  ? "text-farm-terracotta"
                  : "text-farm-emerald"
              }`}
            >
              {metrics.issuesCount}
            </p>
            <p className="text-[11px] text-farm-slate mt-0.5">
              {metrics.issuesCount > 0
                ? `${formatKoboToNaira(metrics.issuesKobo)} needing review`
                : "No open payment issues"}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("REFUNDED")}
            aria-label={`Filter refunded payments (${metrics.refundedCount})`}
            className={`bg-white p-4 sm:px-5 text-left transition-colors cursor-pointer hover:bg-farm-cream/60 ${
              activeTab === "REFUNDED" ? "bg-farm-cream/75" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-farm-slate">
                Refunds processed
              </span>
              {metrics.refundedCount > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-farm-emerald">
                  <span>View</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
            <p className="font-serif text-xl font-bold text-farm-charcoal tabular-nums mt-1">
              {formatKoboToNaira(metrics.totalRefundedKobo)}
            </p>
            <p className="text-[11px] text-farm-slate mt-0.5">
              Across {metrics.refundedCount} payment
              {metrics.refundedCount === 1 ? "" : "s"}
            </p>
          </button>
        </div>
      </section>

      {/* Unified Transactions Ledger Surface */}
      <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
        {/* Integrated Tabs, Search & Gateway Toolbar */}
        <div className="p-4 sm:p-5 border-b border-farm-border bg-farm-cream/40 space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter payments by status"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
            >
              {(
                [
                  {
                    id: "ALL",
                    label: "All",
                    count: allTransactions.length,
                  },
                  {
                    id: "CONFIRMED",
                    label: "Confirmed",
                    count: metrics.confirmedCount,
                  },
                  {
                    id: "PENDING_VERIFICATION",
                    label: "Pending",
                    count: metrics.pendingCount,
                  },
                  {
                    id: "ISSUES",
                    label: "Issues & Failed",
                    count: metrics.issuesCount,
                  },
                  {
                    id: "REFUNDED",
                    label: "Refunded",
                    count: metrics.refundedCount,
                  },
                ] as { id: PaymentFilterTab; label: string; count: number }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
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
                          : tab.id === "ISSUES" && tab.count > 0
                            ? "bg-farm-terracottaTint text-farm-terracotta font-bold"
                            : "bg-farm-cream text-farm-forest"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-2 text-xs shrink-0">
              <p
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="text-farm-slate font-medium tabular-nums"
              >
                Showing {filteredTransactions.length} of{" "}
                {allTransactions.length} payment
                {allTransactions.length === 1 ? "" : "s"}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg font-bold text-farm-emerald hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="relative sm:col-span-8">
              <label htmlFor="payments-search" className="sr-only">
                Search payments by order ref, gateway ref, customer name, or
                phone
              </label>
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="payments-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search #order ref, PSK_/FLW_ ref, customer, or zone..."
                className="w-full min-h-[44px] pl-10 pr-12 py-2 rounded-xl bg-white border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
              />
              {search.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear payment search"
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="payments-gateway-filter" className="sr-only">
                Filter by payment gateway
              </label>
              <select
                id="payments-gateway-filter"
                value={gatewayFilter}
                onChange={(e) =>
                  setGatewayFilter(
                    e.target.value as "ALL" | "PAYSTACK" | "FLUTTERWAVE"
                  )
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald cursor-pointer"
              >
                <option value="ALL">All Gateways</option>
                <option value="PAYSTACK">Paystack</option>
                <option value="FLUTTERWAVE">Flutterwave</option>
              </select>
            </div>
          </div>
        </div>

        {/* Ledger Content or Empty State */}
        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="font-serif text-xl font-semibold text-farm-forest">
              No matching payments
            </p>
            <p className="text-sm text-farm-slate max-w-md mx-auto">
              Clear your active filters or switch back to All to inspect every
              Abuja payment record.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <caption className="sr-only">
                  Abuja payment ledger showing reference, customer, gateway,
                  amount, status, and action
                </caption>
                <thead>
                  <tr className="border-b border-farm-border text-xs font-semibold text-farm-slate bg-white">
                    <th scope="col" className="py-3.5 px-5">
                      Payment
                    </th>
                    <th scope="col" className="py-3.5 px-4">
                      Customer
                    </th>
                    <th scope="col" className="py-3.5 px-4">
                      Gateway
                    </th>
                    <th scope="col" className="py-3.5 px-4 text-right">
                      Amount
                    </th>
                    <th scope="col" className="py-3.5 px-4">
                      Status
                    </th>
                    <th scope="col" className="py-3.5 px-5 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-farm-border">
                  {filteredTransactions.map((tx) => {
                    const requiresAction = needsStaffAction(tx.status);
                    return (
                      <tr
                        key={tx.orderRef}
                        className="hover:bg-farm-cream/35 transition-colors"
                      >
                        <td className="py-4 px-5 align-top">
                          <p className="font-bold text-farm-forest tabular-nums text-xs whitespace-nowrap">
                            #{tx.orderRef}
                          </p>
                          <p className="text-[11px] font-mono text-farm-slate mt-0.5 [overflow-wrap:anywhere]">
                            {tx.gatewayRef}
                          </p>
                          <p className="text-[11px] text-farm-slate mt-0.5 whitespace-nowrap">
                            {formatWatTimestamp(tx.createdAt)} WAT
                          </p>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <p className="font-semibold text-farm-charcoal text-sm leading-snug">
                            {tx.customerName}
                          </p>
                          <p className="text-[11px] text-farm-slate mt-0.5">
                            {tx.zoneName}
                          </p>
                          <a
                            href={`tel:${tx.customerPhone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-farm-emerald hover:underline mt-0.5 whitespace-nowrap"
                          >
                            <Phone className="w-3 h-3" aria-hidden="true" />
                            <span>{tx.customerPhone}</span>
                          </a>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                              tx.gateway === "PAYSTACK"
                                ? "bg-farm-forest text-white"
                                : "bg-farm-turmeric/25 text-farm-deep"
                            }`}
                          >
                            {tx.gateway === "PAYSTACK"
                              ? "Paystack"
                              : "Flutterwave"}
                          </span>
                          <p className="text-[11px] text-farm-slate mt-1 whitespace-nowrap">
                            {tx.channel}
                          </p>
                        </td>

                        <td className="py-4 px-4 text-right align-top">
                          <p className="font-bold text-farm-forest tabular-nums text-sm whitespace-nowrap">
                            {formatKoboToNaira(tx.amountKobo)}
                          </p>
                          {tx.refundedKobo > 0 && (
                            <p className="text-[11px] font-semibold text-farm-terracotta tabular-nums mt-0.5 whitespace-nowrap">
                              Refunded {formatKoboToNaira(tx.refundedKobo)}
                            </p>
                          )}
                        </td>

                        <td className="py-4 px-4 align-top">
                          <PaymentStatusBadge status={tx.status} />
                          {tx.issueSummary && (
                            <p className="text-[11px] text-farm-terracotta mt-1 max-w-[230px] line-clamp-2 leading-snug">
                              {tx.issueSummary}
                            </p>
                          )}
                        </td>

                        <td className="py-4 px-5 text-right align-top">
                          <button
                            type="button"
                            aria-label={`${requiresAction ? "Resolve" : "Inspect"} payment #${tx.orderRef}`}
                            onClick={() => openDrawer(tx.orderRef)}
                            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              requiresAction
                                ? "bg-farm-forest text-white hover:bg-farm-emerald"
                                : "bg-farm-cream border border-farm-border hover:border-farm-emerald text-farm-forest"
                            }`}
                          >
                            {requiresAction ? "Resolve" : "Inspect"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-farm-border">
              {filteredTransactions.map((tx) => {
                const requiresAction = needsStaffAction(tx.status);
                return (
                  <div key={tx.orderRef} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-farm-forest tabular-nums text-sm">
                          #{tx.orderRef}
                        </p>
                        <p className="text-[11px] font-mono text-farm-slate [overflow-wrap:anywhere]">
                          {tx.gatewayRef}
                        </p>
                        <p className="text-[11px] text-farm-slate mt-0.5">
                          {formatWatTimestamp(tx.createdAt)} WAT
                        </p>
                      </div>
                      <PaymentStatusBadge status={tx.status} />
                    </div>

                    <div className="flex items-start justify-between gap-2 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-sm text-farm-charcoal">
                          {tx.customerName}
                        </p>
                        <p className="text-farm-slate">
                          {tx.zoneName} ({tx.gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"},{" "}
                          {tx.channel})
                        </p>
                        <a
                          href={`tel:${tx.customerPhone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1 min-h-[36px] font-semibold text-farm-emerald hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{tx.customerPhone}</span>
                        </a>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-farm-forest tabular-nums text-base">
                          {formatKoboToNaira(tx.amountKobo)}
                        </p>
                        {tx.refundedKobo > 0 && (
                          <p className="text-[11px] font-semibold text-farm-terracotta tabular-nums">
                            Refunded {formatKoboToNaira(tx.refundedKobo)}
                          </p>
                        )}
                      </div>
                    </div>

                    {tx.issueSummary && (
                      <p className="text-xs text-farm-terracotta bg-farm-terracottaTint/60 p-2.5 rounded-xl leading-relaxed">
                        {tx.issueSummary}
                      </p>
                    )}

                    <button
                      type="button"
                      aria-label={`${requiresAction ? "Resolve" : "Inspect"} payment #${tx.orderRef}`}
                      onClick={() => openDrawer(tx.orderRef)}
                      className={`w-full min-h-[44px] rounded-xl text-xs font-bold cursor-pointer ${
                        requiresAction
                          ? "bg-farm-forest text-white"
                          : "bg-farm-cream border border-farm-border text-farm-forest"
                      }`}
                    >
                      {requiresAction ? "Resolve Payment" : "Inspect Payment"}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Focus-Trapped Editorial Settlement-Slip Drawer */}
      {activeTx && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-farm-deep/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) requestCloseDrawer();
          }}
        >
          <div
            ref={drawerRef}
            tabIndex={-1}
            className="w-full max-w-lg bg-farm-cream h-dvh flex flex-col shadow-2xl border-l border-farm-border focus:outline-none"
          >
            {/* Sticky Drawer Header */}
            <div className="px-5 py-3.5 bg-white border-b border-farm-border flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="payment-drawer-title"
                    className="font-serif text-xl font-bold text-farm-forest tabular-nums"
                  >
                    #{activeTx.orderRef}
                  </h2>
                  <PaymentStatusBadge status={activeTx.status} />
                </div>
                <div className="flex flex-wrap items-center gap-x-2 mt-0.5">
                  <span className="text-xs font-mono text-farm-slate [overflow-wrap:anywhere]">
                    {activeTx.gatewayRef}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(activeTx.gatewayRef)}
                    className="min-h-[44px] inline-flex items-center gap-1 px-2.5 -my-2 rounded-lg text-xs font-semibold text-farm-emerald hover:bg-farm-mist/60 transition-colors cursor-pointer"
                  >
                    {copiedRef ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy ref</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={requestCloseDrawer}
                aria-label="Close payment drawer"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-farm-slate hover:text-farm-forest hover:bg-farm-cream shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Unsaved Changes Guard Banner */}
            {confirmDiscardOpen && (
              <div
                role="alert"
                className="px-5 py-3 bg-farm-terracottaTint border-b border-farm-terracotta/30 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
              >
                <span className="font-semibold text-farm-terracotta">
                  Discard unsaved reconciliation draft?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDiscardOpen(false)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-farm-border font-semibold text-farm-forest cursor-pointer"
                  >
                    Keep editing
                  </button>
                  <button
                    type="button"
                    onClick={closeDrawerImmediately}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-farm-terracotta text-white font-bold cursor-pointer"
                  >
                    Discard &amp; Close
                  </button>
                </div>
              </div>
            )}

            {/* Scrollable Settlement Slip Body */}
            <div className="flex-1 overflow-y-auto">
              {/* Flush White Settlement Breakdown Band */}
              <div className="bg-white border-b border-farm-border px-5 py-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-farm-slate">
                    {activeTx.gateway === "PAYSTACK"
                      ? "Paystack"
                      : "Flutterwave"}{" "}
                    ({activeTx.channel})
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold whitespace-nowrap ${
                      activeTx.webhookVerified
                        ? "text-farm-emerald"
                        : "text-farm-terracotta"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {activeTx.webhookVerified
                        ? "Gateway verified"
                        : "Awaiting confirmation"}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2.5 border-t border-farm-border text-xs">
                  <div>
                    <span className="text-farm-slate block">Gross</span>
                    <p className="font-serif text-base font-bold text-farm-forest tabular-nums mt-0.5">
                      {formatKoboToNaira(activeTx.amountKobo)}
                    </p>
                  </div>
                  <div>
                    <span className="text-farm-slate block">Refunded</span>
                    <p className="font-serif text-base font-bold text-farm-terracotta tabular-nums mt-0.5">
                      {formatKoboToNaira(activeTx.refundedKobo)}
                    </p>
                  </div>
                  <div>
                    <span className="text-farm-slate block">
                      {activeTx.status === "DISPUTED"
                        ? "Under Review"
                        : "Net Settled"}
                    </span>
                    <p
                      className={`font-serif text-base font-bold tabular-nums mt-0.5 ${
                        activeTx.status === "CONFIRMED"
                          ? "text-farm-emerald"
                          : "text-farm-slate"
                      }`}
                    >
                      {activeTx.status === "CONFIRMED"
                        ? formatKoboToNaira(activeTx.netKobo)
                        : activeTx.status === "DISPUTED"
                          ? formatKoboToNaira(
                              Math.max(
                                0,
                                activeTx.amountKobo - activeTx.refundedKobo
                              )
                            )
                          : "₦0"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Flush White Customer Band */}
              <div className="bg-white border-b border-farm-border px-5 py-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm text-farm-forest">
                    {activeTx.customerName}
                  </p>
                  {activeTx.hasLinkedOrder && (
                    <Link
                      href={`/admin/orders?ref=${encodeURIComponent(activeTx.orderRef)}`}
                      className="min-h-[36px] inline-flex items-center gap-1 font-bold text-farm-emerald hover:underline shrink-0"
                    >
                      <span>View Order</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
                <p className="text-farm-slate [overflow-wrap:anywhere]">
                  {activeTx.customerEmail}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <a
                    href={`tel:${activeTx.customerPhone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-1 min-h-[36px] font-semibold text-farm-emerald hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeTx.customerPhone}</span>
                  </a>
                  <span className="px-2.5 py-0.5 rounded-full bg-farm-cream border border-farm-border text-farm-forest font-semibold whitespace-nowrap">
                    {activeTx.zoneName}
                  </span>
                </div>
              </div>

              {/* Lower Workspace: Status Notice, Reconciliation Actions & Quiet Audit Trail */}
              <div className="p-5 space-y-5">
                {activeTx.issueSummary && (
                  <div className="rounded-2xl bg-farm-terracottaTint border border-farm-terracotta/30 p-4 space-y-1">
                    <p className="text-xs font-bold text-farm-terracotta flex items-center gap-1.5">
                      <AlertTriangle
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Open Payment Issue</span>
                    </p>
                    <p className="text-xs text-farm-charcoal leading-relaxed">
                      {activeTx.issueSummary}
                    </p>
                  </div>
                )}

                {activeTx.resolutionNote && !activeTx.issueSummary && (
                  <div className="rounded-2xl bg-farm-mist border border-farm-emerald/30 p-4 space-y-1">
                    <p className="text-xs font-bold text-farm-emerald flex items-center gap-1.5">
                      <CheckCircle2
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Latest Verification / Resolution</span>
                    </p>
                    <p className="text-xs text-farm-forest leading-relaxed">
                      {activeTx.resolutionNote}
                    </p>
                  </div>
                )}

                {/* Reconciliation Actions */}
                <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3">
                  <p className="text-xs font-bold text-farm-forest">
                    Reconciliation Actions
                  </p>

                  {actionMode === null &&
                    (activeTx.status === "REFUNDED" ? (
                      <p className="text-xs text-farm-slate bg-farm-cream border border-farm-border rounded-xl p-3">
                        This payment has been fully refunded. No further
                        reconciliation actions are required.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {(activeTx.status === "PENDING_VERIFICATION" ||
                            activeTx.status === "FAILED") && (
                            <button
                              type="button"
                              onClick={() => openActionForm("CONFIRM")}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold hover:bg-farm-emerald transition-colors cursor-pointer"
                            >
                              <CheckCircle2
                                className="w-3.5 h-3.5 text-farm-turmeric"
                                aria-hidden="true"
                              />
                              <span>Confirm Payment</span>
                            </button>
                          )}

                          {(activeTx.status === "DISPUTED" ||
                            activeTx.status === "FAILED") && (
                            <button
                              type="button"
                              onClick={() => openActionForm("RESOLVE")}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-mist border border-farm-emerald/40 text-farm-forest text-xs font-bold hover:bg-farm-emerald hover:text-white transition-colors cursor-pointer"
                            >
                              <Check
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Resolve Issue</span>
                            </button>
                          )}

                          {(activeTx.status === "CONFIRMED" ||
                            activeTx.status === "PENDING_VERIFICATION") && (
                            <button
                              type="button"
                              onClick={() => openActionForm("FLAG")}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-terracottaTint text-farm-terracotta text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
                            >
                              <Flag
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Flag Issue</span>
                            </button>
                          )}

                          {(activeTx.status === "CONFIRMED" ||
                            activeTx.status === "DISPUTED") &&
                            remainingRefundableKobo > 0 && (
                              <button
                                type="button"
                                onClick={() => openActionForm("PARTIAL_REFUND")}
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-farm-forest text-xs font-bold transition-colors cursor-pointer"
                              >
                                <RotateCcw
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Log Partial Refund</span>
                              </button>
                            )}
                        </div>

                        {remainingRefundableKobo === 0 &&
                          (activeTx.status === "CONFIRMED" ||
                            activeTx.status === "DISPUTED") && (
                            <p className="text-[11px] text-farm-slate">
                              Full order amount has already been refunded via
                              partial refund logs.
                            </p>
                          )}
                      </div>
                    ))}

                  {/* Inline Form: Confirm Payment */}
                  {actionMode === "CONFIRM" && (
                    <form onSubmit={handleConfirmPayment} className="space-y-3">
                      <div>
                        <label
                          htmlFor="confirm-verified-checkbox"
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer text-xs text-farm-forest ${
                            fieldError?.field === "confirmCheck"
                              ? "bg-farm-terracottaTint/50 border-farm-terracotta"
                              : "bg-farm-cream border-farm-border"
                          }`}
                        >
                          <input
                            id="confirm-verified-checkbox"
                            type="checkbox"
                            checked={confirmVerifiedCheck}
                            aria-invalid={fieldError?.field === "confirmCheck"}
                            aria-describedby={
                              fieldError?.field === "confirmCheck"
                                ? "confirm-check-error"
                                : undefined
                            }
                            onChange={(e) => {
                              setConfirmVerifiedCheck(e.target.checked);
                              if (fieldError?.field === "confirmCheck") {
                                setFieldError(null);
                              }
                            }}
                            className="mt-0.5 w-4 h-4 accent-farm-emerald shrink-0 cursor-pointer"
                          />
                          <span>
                            I have verified settlement of{" "}
                            <strong>
                              {formatKoboToNaira(activeTx.amountKobo)}
                            </strong>{" "}
                            ({activeTx.gatewayRef}) on the{" "}
                            {activeTx.gateway === "PAYSTACK"
                              ? "Paystack"
                              : "Flutterwave"}{" "}
                            dashboard.
                          </span>
                        </label>
                        {fieldError?.field === "confirmCheck" && (
                          <p
                            id="confirm-check-error"
                            role="alert"
                            className="text-xs font-semibold text-farm-terracotta mt-1.5"
                          >
                            {fieldError.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="confirm-payment-note"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Verification note (optional)
                        </label>
                        <input
                          id="confirm-payment-note"
                          type="text"
                          value={confirmNote}
                          onChange={(e) => setConfirmNote(e.target.value)}
                          placeholder="e.g. Verified settlement batch #441"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelActionForm}
                          className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-farm-slate hover:text-farm-forest cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-farm-forest hover:bg-farm-emerald text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          Confirm Payment
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Inline Form: Resolve Issue */}
                  {actionMode === "RESOLVE" && (
                    <form onSubmit={handleResolveIssue} className="space-y-3">
                      <div>
                        <label
                          htmlFor="resolve-outcome"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Resolution outcome
                        </label>
                        <select
                          id="resolve-outcome"
                          value={resolveOutcome}
                          onChange={(e) =>
                            setResolveOutcome(
                              e.target.value as "CONFIRMED" | "REFUNDED"
                            )
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs font-semibold text-farm-forest cursor-pointer"
                        >
                          <option value="CONFIRMED">
                            Resolve &amp; Confirm Payment
                          </option>
                          <option value="REFUNDED">
                            Resolve as Full Refund
                          </option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="resolve-note"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Resolution note *
                        </label>
                        <textarea
                          id="resolve-note"
                          rows={2}
                          aria-invalid={fieldError?.field === "resolveNote"}
                          aria-describedby={
                            fieldError?.field === "resolveNote"
                              ? "resolve-note-error"
                              : undefined
                          }
                          value={resolveNote}
                          onChange={(e) => {
                            setResolveNote(e.target.value);
                            if (fieldError?.field === "resolveNote") {
                              setFieldError(null);
                            }
                          }}
                          placeholder="e.g. Confirmed single settlement on Flutterwave; bank reversed duplicate hold."
                          className={`w-full px-3 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-xs ${
                            fieldError?.field === "resolveNote"
                              ? "border-farm-terracotta"
                              : "border-farm-border"
                          }`}
                        />
                        {fieldError?.field === "resolveNote" && (
                          <p
                            id="resolve-note-error"
                            role="alert"
                            className="text-xs font-semibold text-farm-terracotta mt-1"
                          >
                            {fieldError.message}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelActionForm}
                          className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-farm-slate hover:text-farm-forest cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className={`min-h-[44px] px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                            resolveOutcome === "REFUNDED"
                              ? "bg-farm-terracotta"
                              : "bg-farm-forest hover:bg-farm-emerald"
                          }`}
                        >
                          Confirm Resolution
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Inline Form: Flag Issue */}
                  {actionMode === "FLAG" && (
                    <form onSubmit={handleFlagIssue} className="space-y-3">
                      <div>
                        <label
                          htmlFor="flag-status"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Issue type
                        </label>
                        <select
                          id="flag-status"
                          value={flagStatus}
                          onChange={(e) =>
                            setFlagStatus(
                              e.target.value as "DISPUTED" | "FAILED"
                            )
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs font-semibold text-farm-forest cursor-pointer"
                        >
                          <option value="DISPUTED">
                            Issue / Customer dispute
                          </option>
                          <option value="FAILED">
                            Failed / Reversed payment
                          </option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="flag-summary"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Issue details *
                        </label>
                        <textarea
                          id="flag-summary"
                          rows={2}
                          aria-invalid={fieldError?.field === "flagSummary"}
                          aria-describedby={
                            fieldError?.field === "flagSummary"
                              ? "flag-summary-error"
                              : undefined
                          }
                          value={flagSummary}
                          onChange={(e) => {
                            setFlagSummary(e.target.value);
                            if (fieldError?.field === "flagSummary") {
                              setFieldError(null);
                            }
                          }}
                          placeholder="e.g. Customer reported double debit or missing settlement alert."
                          className={`w-full px-3 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-xs ${
                            fieldError?.field === "flagSummary"
                              ? "border-farm-terracotta"
                              : "border-farm-border"
                          }`}
                        />
                        {fieldError?.field === "flagSummary" && (
                          <p
                            id="flag-summary-error"
                            role="alert"
                            className="text-xs font-semibold text-farm-terracotta mt-1"
                          >
                            {fieldError.message}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelActionForm}
                          className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-farm-slate hover:text-farm-forest cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold cursor-pointer"
                        >
                          Log Issue
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Inline Form: Partial Refund */}
                  {actionMode === "PARTIAL_REFUND" && (
                    <form
                      onSubmit={handleLogPartialRefund}
                      className="space-y-3"
                    >
                      <div>
                        <label
                          htmlFor="tx-refund-naira"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Refund amount (Naira) *
                        </label>
                        <input
                          id="tx-refund-naira"
                          type="text"
                          inputMode="numeric"
                          aria-invalid={fieldError?.field === "refundAmount"}
                          aria-describedby={
                            fieldError?.field === "refundAmount"
                              ? "tx-refund-amount-error"
                              : "tx-refund-amount-help"
                          }
                          value={refundAmountNaira}
                          onChange={(e) => {
                            setRefundAmountNaira(
                              formatNairaInput(e.target.value)
                            );
                            if (fieldError?.field === "refundAmount") {
                              setFieldError(null);
                            }
                          }}
                          placeholder="e.g. 3,500"
                          className={`w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border text-base sm:text-xs tabular-nums font-semibold ${
                            fieldError?.field === "refundAmount"
                              ? "border-farm-terracotta"
                              : "border-farm-border"
                          }`}
                        />
                        <p
                          id="tx-refund-amount-help"
                          className="text-[11px] text-farm-slate mt-1"
                        >
                          Max refundable:{" "}
                          {formatKoboToNaira(remainingRefundableKobo)}
                        </p>
                        {fieldError?.field === "refundAmount" && (
                          <p
                            id="tx-refund-amount-error"
                            role="alert"
                            className="text-xs font-semibold text-farm-terracotta mt-1"
                          >
                            {fieldError.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor="tx-refund-reason"
                          className="block text-xs font-semibold text-farm-forest mb-1"
                        >
                          Reason *
                        </label>
                        <input
                          id="tx-refund-reason"
                          type="text"
                          aria-invalid={fieldError?.field === "refundReason"}
                          aria-describedby={
                            fieldError?.field === "refundReason"
                              ? "tx-refund-reason-error"
                              : undefined
                          }
                          value={refundReason}
                          onChange={(e) => {
                            setRefundReason(e.target.value);
                            if (fieldError?.field === "refundReason") {
                              setFieldError(null);
                            }
                          }}
                          placeholder="e.g. Auto-refund for unavailable Sweet Plantain"
                          className={`w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border text-base sm:text-xs ${
                            fieldError?.field === "refundReason"
                              ? "border-farm-terracotta"
                              : "border-farm-border"
                          }`}
                        />
                        {fieldError?.field === "refundReason" && (
                          <p
                            id="tx-refund-reason-error"
                            role="alert"
                            className="text-xs font-semibold text-farm-terracotta mt-1"
                          >
                            {fieldError.message}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelActionForm}
                          className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-farm-slate hover:text-farm-forest cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold cursor-pointer"
                        >
                          Log Partial Refund
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Quiet Editorial Audit Trail (no redundant card chrome) */}
                <div className="pt-1 space-y-3">
                  <p className="text-xs font-bold text-farm-forest">
                    Payment History ({activeTx.auditTrail.length})
                  </p>
                  <ol className="space-y-3.5 border-l-2 border-farm-border pl-4 ml-1.5">
                    {activeTx.auditTrail.map((entry) => (
                      <li
                        key={entry.id}
                        className="relative space-y-0.5 text-xs"
                      >
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full bg-farm-emerald absolute -left-[22px] top-1 border-2 border-farm-cream"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-farm-forest">
                            {entry.action}
                          </span>
                          <span className="text-[11px] text-farm-slate shrink-0">
                            {formatWatTimestamp(entry.createdAt)} WAT
                          </span>
                        </div>
                        <p className="text-farm-charcoal leading-relaxed">
                          {entry.note}
                        </p>
                        <p className="text-[11px] text-farm-slate">
                          By {entry.actor}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-72 rounded-2xl bg-white border border-farm-border animate-pulse" />
      }
    >
      <AdminPaymentsContent />
    </Suspense>
  );
}
