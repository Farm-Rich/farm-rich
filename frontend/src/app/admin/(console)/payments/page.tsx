"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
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

function formatShortTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function AdminPaymentsPage() {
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

  // Action form inputs inside drawer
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
  const [actionError, setActionError] = useState<string | null>(null);

  const drawerRef = useRef<HTMLDivElement>(null);

  useModalLock({
    isOpen: Boolean(selectedRef),
    onClose: () => {
      setSelectedRef(null);
      setActionMode(null);
      setActionError(null);
    },
    containerRef: drawerRef,
  });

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
              ? "Webhook Verified & Paid"
              : "Order Checkout Logged",
          note: `${ord.gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"} reference ${ord.gatewayRef} linked to ${ord.zoneName} order.`,
          actor:
            ord.gateway === "PAYSTACK"
              ? "Paystack Webhook"
              : "Flutterwave Webhook",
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
        const refundedKobo = refundsByRef[tx.orderRef] || 0;
        const effectiveRefunded =
          tx.status === "REFUNDED" ? tx.amountKobo : refundedKobo;
        const netKobo =
          tx.status === "CONFIRMED" || tx.status === "DISPUTED"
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

  const metrics = useMemo(() => {
    let grossConfirmedKobo = 0;
    let netInflowKobo = 0;
    let confirmedCount = 0;
    let pendingKobo = 0;
    let pendingCount = 0;
    let issuesKobo = 0;
    let issuesCount = 0;
    let refundedCount = 0;
    let paystackKobo = 0;
    let paystackCount = 0;
    let flutterwaveKobo = 0;
    let flutterwaveCount = 0;

    for (const tx of allTransactions) {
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

    const totalRefundsKobo = refundLogs.reduce(
      (sum, r) => sum + r.amountKobo,
      0
    );

    return {
      grossConfirmedKobo,
      netInflowKobo,
      confirmedCount,
      pendingKobo,
      pendingCount,
      issuesKobo,
      issuesCount,
      refundedCount,
      totalRefundsKobo,
      paystackKobo,
      paystackCount,
      flutterwaveKobo,
      flutterwaveCount,
    };
  }, [allTransactions, refundLogs]);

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
    setActionError(null);
    setConfirmNote("");
    setFlagSummary("");
    setFlagStatus("DISPUTED");
    setResolveNote("");
    setResolveOutcome("CONFIRMED");
    setRefundAmountNaira("");
    setRefundReason("");
  }

  function handleCopyRef(refText: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(refText).catch(() => {});
    }
    showToast(`Copied reference ${refText}.`);
  }

  function handleConfirmPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    confirmPaymentTransaction({
      orderRef: activeTx.orderRef,
      note: confirmNote,
    });
    showToast(`Confirmed payment for #${activeTx.orderRef}.`);
    setActionMode(null);
    setConfirmNote("");
    setActionError(null);
  }

  function handleFlagIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    if (flagSummary.trim().length < 5) {
      setActionError("Describe the payment issue before flagging.");
      return;
    }
    flagPaymentIssue({
      orderRef: activeTx.orderRef,
      issueSummary: flagSummary,
      status: flagStatus,
    });
    showToast(`Logged payment issue on #${activeTx.orderRef}.`);
    setActionMode(null);
    setFlagSummary("");
    setActionError(null);
  }

  function handleResolveIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    if (resolveNote.trim().length < 5) {
      setActionError("Add a brief resolution note for the finance audit trail.");
      return;
    }
    resolvePaymentIssue({
      orderRef: activeTx.orderRef,
      resolutionNote: resolveNote,
      nextStatus: resolveOutcome,
    });
    showToast(
      `Resolved #${activeTx.orderRef} as ${formatPaymentStatus(resolveOutcome)}.`
    );
    setActionMode(null);
    setResolveNote("");
    setActionError(null);
  }

  function handleLogPartialRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTx) return;
    const kobo = parseNairaInputToKobo(refundAmountNaira);
    const remainingKobo = Math.max(0, activeTx.amountKobo - activeTx.refundedKobo);
    if (kobo <= 0 || kobo > remainingKobo) {
      setActionError(
        `Enter a refund amount between ₦1 and ${formatKoboToNaira(remainingKobo)}.`
      );
      return;
    }
    if (refundReason.trim().length < 4) {
      setActionError("Enter the reason for this partial refund.");
      return;
    }
    logPartialRefund({
      orderId: activeTx.orderId || activeTx.id,
      orderRef: activeTx.orderRef,
      amountKobo: kobo,
      reason: refundReason,
    });
    showToast(
      `Logged ${formatKoboToNaira(kobo)} partial refund for #${activeTx.orderRef}.`
    );
    setActionMode(null);
    setRefundAmountNaira("");
    setRefundReason("");
    setActionError(null);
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
      "Net Inflow (NGN)",
      "Status",
      "Webhook Verified",
      "Created At",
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
      tx.createdAt,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `farm-rich-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Exported payments reconciliation CSV.");
  }

  const totalGatewayInflow = metrics.paystackKobo + metrics.flutterwaveKobo;
  const paystackShare =
    totalGatewayInflow > 0
      ? Math.round((metrics.paystackKobo / totalGatewayInflow) * 100)
      : 50;

  const hasActiveFilters =
    activeTab !== "ALL" || gatewayFilter !== "ALL" || search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Cash Inflow KPI Ledger */}
      <section className="rounded-2xl bg-white border border-farm-border divide-y sm:divide-y-0 sm:divide-x divide-farm-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Confirmed cash inflow
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-0.5">
            {formatKoboToNaira(metrics.netInflowKobo)}
          </p>
          <p className="text-[11px] text-farm-slate mt-1">
            {metrics.confirmedCount} confirmed tx (Gross{" "}
            {formatKoboToNaira(metrics.grossConfirmedKobo)})
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Pending confirmation
          </span>
          <p className="font-serif text-2xl font-bold text-farm-turmeric tabular-nums mt-0.5">
            {formatKoboToNaira(metrics.pendingKobo)}
          </p>
          <p className="text-[11px] text-farm-slate mt-1">
            {metrics.pendingCount} transfer
            {metrics.pendingCount === 1 ? "" : "s"} awaiting webhook
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Issues &amp; failed
          </span>
          <p
            className={`font-serif text-2xl font-bold tabular-nums mt-0.5 ${
              metrics.issuesCount > 0
                ? "text-farm-terracotta"
                : "text-farm-emerald"
            }`}
          >
            {metrics.issuesCount}
          </p>
          <p className="text-[11px] text-farm-slate mt-1">
            {metrics.issuesCount > 0
              ? `${formatKoboToNaira(metrics.issuesKobo)} needing review`
              : "All payment issues resolved"}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Partial refunds logged
          </span>
          <p className="font-serif text-2xl font-bold text-farm-charcoal tabular-nums mt-0.5">
            {formatKoboToNaira(metrics.totalRefundsKobo)}
          </p>
          <p className="text-[11px] text-farm-slate mt-1">
            {refundLogs.length} refund log{refundLogs.length === 1 ? "" : "s"}
          </p>
        </div>
      </section>

      {/* Gateway Settlement Split + CSV Export */}
      <section className="rounded-2xl bg-white border border-farm-border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-farm-forest shrink-0" />
              <span className="font-semibold text-farm-forest">Paystack:</span>
              <span className="font-bold text-farm-charcoal tabular-nums">
                {formatKoboToNaira(metrics.paystackKobo)}
              </span>
              <span className="text-farm-slate">
                ({metrics.paystackCount} tx)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-farm-turmeric shrink-0" />
              <span className="font-semibold text-farm-forest">
                Flutterwave:
              </span>
              <span className="font-bold text-farm-charcoal tabular-nums">
                {formatKoboToNaira(metrics.flutterwaveKobo)}
              </span>
              <span className="text-farm-slate">
                ({metrics.flutterwaveCount} tx)
              </span>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-farm-turmeric/40 overflow-hidden flex">
            <div
              className="h-full bg-farm-forest transition-all duration-300"
              style={{ width: `${paystackShare}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest shrink-0 transition-colors"
        >
          <Download className="w-4 h-4 text-farm-emerald" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </section>

      {/* Quick Status Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            { id: "ALL", label: "All transactions", count: allTransactions.length },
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
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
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

      {/* Search + Gateway Filter */}
      <section className="rounded-2xl bg-white border border-farm-border p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="relative sm:col-span-8">
          <label htmlFor="payments-search" className="sr-only">
            Search transactions by order ref, gateway ref, customer name, or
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
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear payment search"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest"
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
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
          >
            <option value="ALL">All Gateways</option>
            <option value="PAYSTACK">Paystack</option>
            <option value="FLUTTERWAVE">Flutterwave</option>
          </select>
        </div>
      </section>

      {/* Transactions Ledger */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-2xl bg-white border border-farm-border p-10 text-center space-y-3">
          <p className="font-serif text-xl font-semibold text-farm-forest">
            No matching transactions
          </p>
          <p className="text-sm text-farm-slate">
            Adjust your gateway filter or search term to view all Abuja payment
            records.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setActiveTab("ALL");
                setGatewayFilter("ALL");
                setSearch("");
              }}
              className="min-h-[40px] px-5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-farm-cream/70 border-b border-farm-border text-xs font-semibold text-farm-slate">
                  <th className="py-3.5 px-5">Transaction</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Gateway</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-farm-border text-sm">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx.orderRef}
                    className="hover:bg-farm-cream/40 transition-colors"
                  >
                    <td className="py-3.5 px-5 align-top">
                      <p className="font-bold text-farm-forest tabular-nums text-xs">
                        #{tx.orderRef}
                      </p>
                      <p className="text-[11px] font-mono text-farm-slate mt-0.5">
                        {tx.gatewayRef}
                      </p>
                      <p className="text-[11px] text-farm-slate mt-0.5">
                        {formatShortTimestamp(tx.createdAt)}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <p className="font-semibold text-farm-charcoal text-xs">
                        {tx.customerName}
                      </p>
                      <p className="text-[11px] text-farm-slate mt-0.5">
                        {tx.zoneName}
                      </p>
                      <a
                        href={`tel:${tx.customerPhone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-farm-emerald hover:underline mt-0.5"
                      >
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        <span>{tx.customerPhone}</span>
                      </a>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          tx.gateway === "PAYSTACK"
                            ? "bg-farm-forest text-white"
                            : "bg-farm-turmeric/25 text-farm-deep"
                        }`}
                      >
                        {tx.gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"}
                      </span>
                      <p className="text-[11px] text-farm-slate mt-1">
                        {tx.channel}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 text-right align-top">
                      <p className="font-bold text-farm-forest tabular-nums text-xs">
                        {formatKoboToNaira(tx.amountKobo)}
                      </p>
                      {tx.refundedKobo > 0 && (
                        <p className="text-[11px] font-semibold text-farm-terracotta tabular-nums mt-0.5">
                          Refunded {formatKoboToNaira(tx.refundedKobo)}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusPillClass(
                          tx.status
                        )}`}
                      >
                        {tx.status === "CONFIRMED" && (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {tx.status === "PENDING_VERIFICATION" && (
                          <Clock className="w-3 h-3" aria-hidden="true" />
                        )}
                        {tx.status === "DISPUTED" && (
                          <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        )}
                        {tx.status === "FAILED" && (
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{formatPaymentStatus(tx.status)}</span>
                      </span>
                      {tx.issueSummary && (
                        <p className="text-[11px] text-farm-terracotta mt-1 max-w-[220px] line-clamp-2">
                          {tx.issueSummary}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-5 text-right align-top">
                      <button
                        type="button"
                        onClick={() => openDrawer(tx.orderRef)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-farm-border">
            {filteredTransactions.map((tx) => (
              <div key={tx.orderRef} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-farm-forest tabular-nums text-sm">
                      #{tx.orderRef}
                    </p>
                    <p className="text-[11px] font-mono text-farm-slate">
                      {tx.gatewayRef}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${getStatusPillClass(
                      tx.status
                    )}`}
                  >
                    {formatPaymentStatus(tx.status)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-farm-charcoal">
                      {tx.customerName}
                    </p>
                    <p className="text-farm-slate">
                      {tx.gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"} (
                      {tx.channel})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-farm-forest tabular-nums text-sm">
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
                  <p className="text-xs text-farm-terracotta bg-farm-terracottaTint/60 p-2.5 rounded-xl">
                    {tx.issueSummary}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => openDrawer(tx.orderRef)}
                  className="w-full min-h-[42px] rounded-xl bg-farm-cream border border-farm-border text-xs font-bold text-farm-forest"
                >
                  Inspect &amp; Resolve
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Focus-Trapped Transaction Detail & Resolution Drawer */}
      {activeTx && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-farm-deep/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedRef(null);
              setActionMode(null);
            }
          }}
        >
          <div
            ref={drawerRef}
            tabIndex={-1}
            className="w-full max-w-lg bg-farm-cream h-dvh flex flex-col shadow-2xl border-l border-farm-border focus:outline-none"
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-white border-b border-farm-border flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="payment-drawer-title"
                    className="font-serif text-xl font-bold text-farm-forest tabular-nums"
                  >
                    #{activeTx.orderRef}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusPillClass(
                      activeTx.status
                    )}`}
                  >
                    {formatPaymentStatus(activeTx.status)}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-mono text-farm-slate">
                    {activeTx.gatewayRef}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(activeTx.gatewayRef)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-farm-emerald hover:underline"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>Copy ref</span>
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRef(null);
                  setActionMode(null);
                }}
                aria-label="Close transaction drawer"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-farm-slate hover:text-farm-forest hover:bg-farm-cream shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Amount & Settlement Breakdown */}
              <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-farm-slate">
                    {activeTx.gateway === "PAYSTACK"
                      ? "Paystack"
                      : "Flutterwave"}{" "}
                    ({activeTx.channel})
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                      activeTx.webhookVerified
                        ? "text-farm-emerald"
                        : "text-farm-terracotta"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {activeTx.webhookVerified
                        ? "Webhook verified"
                        : "Awaiting webhook"}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-farm-border text-xs">
                  <div>
                    <span className="text-farm-slate block">Gross</span>
                    <p className="font-bold text-farm-forest tabular-nums mt-0.5">
                      {formatKoboToNaira(activeTx.amountKobo)}
                    </p>
                  </div>
                  <div>
                    <span className="text-farm-slate block">Refunded</span>
                    <p className="font-bold text-farm-terracotta tabular-nums mt-0.5">
                      {formatKoboToNaira(activeTx.refundedKobo)}
                    </p>
                  </div>
                  <div>
                    <span className="text-farm-slate block">Net Inflow</span>
                    <p className="font-bold text-farm-emerald tabular-nums mt-0.5">
                      {formatKoboToNaira(activeTx.netKobo)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Active Issue or Resolution Banner */}
              {activeTx.issueSummary && (
                <div className="rounded-2xl bg-farm-terracottaTint border border-farm-terracotta/30 p-4 space-y-1">
                  <p className="text-xs font-bold text-farm-terracotta flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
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
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Latest Verification / Resolution</span>
                  </p>
                  <p className="text-xs text-farm-forest leading-relaxed">
                    {activeTx.resolutionNote}
                  </p>
                </div>
              )}

              {/* Customer Info */}
              <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm text-farm-forest">
                    {activeTx.customerName}
                  </p>
                  {activeTx.hasLinkedOrder && (
                    <Link
                      href={`/admin/orders?ref=${encodeURIComponent(activeTx.orderRef)}`}
                      className="inline-flex items-center gap-1 font-bold text-farm-emerald hover:underline"
                    >
                      <span>View Order</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
                <p className="text-farm-slate">{activeTx.customerEmail}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <a
                    href={`tel:${activeTx.customerPhone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-1 font-semibold text-farm-emerald hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeTx.customerPhone}</span>
                  </a>
                  <span className="px-2.5 py-0.5 rounded-full bg-farm-cream border border-farm-border text-farm-forest font-semibold">
                    {activeTx.zoneName}
                  </span>
                </div>
              </div>

              {/* Explicit Resolution & Finance Actions */}
              <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3">
                <p className="text-xs font-bold text-farm-forest">
                  Reconciliation Actions
                </p>

                {actionMode === null && (
                  <div className="flex flex-wrap gap-2">
                    {(activeTx.status === "PENDING_VERIFICATION" ||
                      activeTx.status === "FAILED") && (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setActionMode("CONFIRM");
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold hover:bg-farm-emerald transition-colors"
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
                        onClick={() => {
                          setActionError(null);
                          setActionMode("RESOLVE");
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-mist border border-farm-emerald/40 text-farm-forest text-xs font-bold hover:bg-farm-emerald hover:text-white transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Resolve Issue</span>
                      </button>
                    )}

                    {(activeTx.status === "CONFIRMED" ||
                      activeTx.status === "PENDING_VERIFICATION") && (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setActionMode("FLAG");
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-terracottaTint text-farm-terracotta text-xs font-bold hover:opacity-90 transition-opacity"
                      >
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Flag Issue</span>
                      </button>
                    )}

                    {(activeTx.status === "CONFIRMED" ||
                      activeTx.status === "DISPUTED") &&
                      activeTx.amountKobo - activeTx.refundedKobo > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setActionMode("PARTIAL_REFUND");
                          }}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-farm-forest text-xs font-bold transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Log Partial Refund</span>
                        </button>
                      )}
                  </div>
                )}

                {/* Inline Form: Confirm Payment */}
                {actionMode === "CONFIRM" && (
                  <form onSubmit={handleConfirmPayment} className="space-y-3">
                    <p className="text-xs text-farm-slate">
                      Confirm this transaction only after verifying the inflow on
                      your{" "}
                      {activeTx.gateway === "PAYSTACK"
                        ? "Paystack"
                        : "Flutterwave"}{" "}
                      dashboard.
                    </p>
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
                        placeholder="e.g. Verified NIP settlement batch #441"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActionMode(null)}
                        className="min-h-[40px] px-3 py-2 text-xs font-semibold text-farm-slate"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold"
                      >
                        Confirm &amp; Mark Paid
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Form: Resolve Issue */}
                {actionMode === "RESOLVE" && (
                  <form onSubmit={handleResolveIssue} className="space-y-3">
                    {actionError && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-farm-terracotta bg-farm-terracottaTint p-2.5 rounded-xl"
                      >
                        {actionError}
                      </p>
                    )}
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
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs font-semibold text-farm-forest"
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
                        value={resolveNote}
                        onChange={(e) => {
                          setResolveNote(e.target.value);
                          setActionError(null);
                        }}
                        placeholder="e.g. Confirmed single settlement on Flutterwave; bank reversed duplicate hold."
                        className="w-full px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActionMode(null)}
                        className="min-h-[40px] px-3 py-2 text-xs font-semibold text-farm-slate"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-farm-forest text-white text-xs font-bold"
                      >
                        Confirm Resolution
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Form: Flag Issue */}
                {actionMode === "FLAG" && (
                  <form onSubmit={handleFlagIssue} className="space-y-3">
                    {actionError && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-farm-terracotta bg-farm-terracottaTint p-2.5 rounded-xl"
                      >
                        {actionError}
                      </p>
                    )}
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
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs font-semibold text-farm-forest"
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
                        value={flagSummary}
                        onChange={(e) => {
                          setFlagSummary(e.target.value);
                          setActionError(null);
                        }}
                        placeholder="e.g. Customer reported double debit or missing settlement alert."
                        className="w-full px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActionMode(null)}
                        className="min-h-[40px] px-3 py-2 text-xs font-semibold text-farm-slate"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                      >
                        Log Issue
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Form: Partial Refund */}
                {actionMode === "PARTIAL_REFUND" && (
                  <form onSubmit={handleLogPartialRefund} className="space-y-3">
                    {actionError && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-farm-terracotta bg-farm-terracottaTint p-2.5 rounded-xl"
                      >
                        {actionError}
                      </p>
                    )}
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
                        value={refundAmountNaira}
                        onChange={(e) => {
                          setRefundAmountNaira(formatNairaInput(e.target.value));
                          setActionError(null);
                        }}
                        placeholder="e.g. 3,500"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs tabular-nums font-semibold"
                      />
                      <p className="text-[11px] text-farm-slate mt-1">
                        Max refundable:{" "}
                        {formatKoboToNaira(
                          Math.max(0, activeTx.amountKobo - activeTx.refundedKobo)
                        )}
                      </p>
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
                        value={refundReason}
                        onChange={(e) => {
                          setRefundReason(e.target.value);
                          setActionError(null);
                        }}
                        placeholder="e.g. Auto-refund for unavailable Sweet Plantain"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActionMode(null)}
                        className="min-h-[40px] px-3 py-2 text-xs font-semibold text-farm-slate"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                      >
                        Confirm Partial Refund
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Audit & Resolution Timeline */}
              <div className="rounded-2xl bg-white border border-farm-border p-4 space-y-3">
                <p className="text-xs font-bold text-farm-forest">
                  Payment Audit Trail ({activeTx.auditTrail.length})
                </p>
                <ol className="space-y-3 border-l-2 border-farm-border pl-3.5 ml-1">
                  {activeTx.auditTrail.map((entry) => (
                    <li key={entry.id} className="relative space-y-0.5 text-xs">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-farm-emerald absolute -left-[20px] top-1 border-2 border-white"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-farm-forest">
                          {entry.action}
                        </span>
                        <span className="text-[11px] text-farm-slate shrink-0">
                          {formatShortTimestamp(entry.createdAt)}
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
      )}
    </div>
  );
}
