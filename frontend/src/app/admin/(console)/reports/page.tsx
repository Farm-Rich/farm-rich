"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Download, RotateCcw } from "lucide-react";
import { formatKoboToNaira } from "@/lib/format";
import { useAdminStore } from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

export default function AdminReportsPage() {
  const opsOrders = useAdminStore((s) => s.opsOrders);
  const refundLogs = useAdminStore((s) => s.refundLogs);
  const paymentExceptions = useAdminStore((s) => s.paymentExceptions);
  const paymentOverrides = useAdminStore((s) => s.paymentOverrides);
  const customerOrders = useAuthStore((s) => s.orders);
  const showToast = useCartStore((s) => s.showToast);

  const paidOrders = useMemo(
    () =>
      [...customerOrders, ...opsOrders].filter((ord) => {
        const overrideStatus = paymentOverrides[ord.orderRef]?.status;
        if (overrideStatus) return overrideStatus === "CONFIRMED";
        return ord.status === "PAID";
      }),
    [customerOrders, opsOrders, paymentOverrides]
  );

  const confirmedExceptions = useMemo(
    () => paymentExceptions.filter((exc) => exc.status === "CONFIRMED"),
    [paymentExceptions]
  );

  const grossRevenueKobo =
    paidOrders.reduce((sum, o) => sum + o.totalPaidKobo, 0) +
    confirmedExceptions.reduce((sum, e) => sum + e.amountKobo, 0);
  const deliveryFeesKobo = paidOrders.reduce(
    (sum, o) => sum + o.deliveryFeeKobo,
    0
  );
  const discountsKobo = paidOrders.reduce((sum, o) => sum + o.discountKobo, 0);
  const partialRefundedKobo = refundLogs.reduce(
    (sum, r) => sum + r.amountKobo,
    0
  );
  const confirmedRefs = new Set([
    ...paidOrders.map((o) => o.orderRef),
    ...confirmedExceptions.map((e) => e.orderRef),
  ]);
  const refundedOnConfirmedKobo = refundLogs
    .filter((r) => confirmedRefs.has(r.orderRef))
    .reduce((sum, r) => sum + r.amountKobo, 0);
  const netRevenueKobo = Math.max(0, grossRevenueKobo - refundedOnConfirmedKobo);

  const paystackKobo =
    paidOrders
      .filter((o) => o.gateway === "PAYSTACK")
      .reduce((sum, o) => sum + o.totalPaidKobo, 0) +
    confirmedExceptions
      .filter((e) => e.gateway === "PAYSTACK")
      .reduce((sum, e) => sum + e.amountKobo, 0);
  const flutterwaveKobo =
    paidOrders
      .filter((o) => o.gateway === "FLUTTERWAVE")
      .reduce((sum, o) => sum + o.totalPaidKobo, 0) +
    confirmedExceptions
      .filter((e) => e.gateway === "FLUTTERWAVE")
      .reduce((sum, e) => sum + e.amountKobo, 0);
  const paystackCount =
    paidOrders.filter((o) => o.gateway === "PAYSTACK").length +
    confirmedExceptions.filter((e) => e.gateway === "PAYSTACK").length;
  const flutterwaveCount =
    paidOrders.filter((o) => o.gateway === "FLUTTERWAVE").length +
    confirmedExceptions.filter((e) => e.gateway === "FLUTTERWAVE").length;

  const productDemand = useMemo(() => {
    const map = new Map<
      string,
      { name: string; units: number; revenueKobo: number }
    >();
    for (const ord of paidOrders) {
      for (const item of ord.items) {
        const key = item.productNameSnapshot;
        const existing = map.get(key);
        const lineKobo = item.lockedUnitPriceKobo * item.quantity;
        if (existing) {
          existing.units += item.quantity;
          existing.revenueKobo += lineKobo;
        } else {
          map.set(key, {
            name: key,
            units: item.quantity,
            revenueKobo: lineKobo,
          });
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.revenueKobo - a.revenueKobo
    );
  }, [paidOrders]);

  function handleExportCsv() {
    const headers = [
      "OrderRef",
      "Gateway",
      "GatewayRef",
      "PlanType",
      "Zone",
      "Buyer",
      "SubtotalKobo",
      "DiscountKobo",
      "DeliveryFeeKobo",
      "TotalPaidKobo",
    ];
    const rows = paidOrders.map((o) =>
      [
        o.orderRef,
        o.gateway,
        o.gatewayRef,
        o.planType,
        `"${o.zoneName}"`,
        `"${o.buyerName}"`,
        o.subtotalKobo,
        o.discountKobo,
        o.deliveryFeeKobo,
        o.totalPaidKobo,
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `farm-rich-reconciliation-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Exported Abuja sales reconciliation CSV.");
  }

  return (
    <div className="space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-farm-slate">
          All revenue totals are calculated strictly in integer Kobo before
          formatting to NGN.
        </p>
        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-farm-forest text-white text-xs font-bold self-start sm:self-auto shrink-0"
        >
          <Download className="w-4 h-4 text-farm-turmeric" aria-hidden="true" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Financial Ledger */}
      <section className="rounded-2xl overflow-hidden border border-farm-border bg-farm-border gap-px grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bg-white p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Gross paid revenue
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1">
            {formatKoboToNaira(grossRevenueKobo)}
          </p>
          <span className="text-xs text-farm-slate mt-0.5 block">
            Across {paidOrders.length + confirmedExceptions.length} confirmed
            payments
          </span>
        </div>

        <div className="bg-white p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Net revenue (after refunds)
          </span>
          <p className="font-serif text-2xl font-bold text-farm-emerald tabular-nums mt-1">
            {formatKoboToNaira(netRevenueKobo)}
          </p>
          <span className="text-xs text-farm-slate mt-0.5 block">
            {formatKoboToNaira(partialRefundedKobo)} partial refunds logged
          </span>
        </div>

        <div className="bg-white p-5">
          <span className="text-xs font-medium text-farm-slate block">
            Abuja delivery fees
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1">
            {formatKoboToNaira(deliveryFeesKobo)}
          </p>
          <span className="text-xs text-farm-slate mt-0.5 block">
            Zone-tiered rider allocation
          </span>
        </div>

        <div className="bg-white p-5">
          <span className="text-xs font-medium text-farm-slate block">
            4-week discounts granted
          </span>
          <p className="font-serif text-2xl font-bold text-farm-forest tabular-nums mt-1">
            {formatKoboToNaira(discountsKobo)}
          </p>
          <span className="text-xs text-farm-slate mt-0.5 block">
            8% subscription lock
          </span>
        </div>
      </section>

      {/* Gateway Split + Product Demand */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-2xl bg-white border border-farm-border p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-farm-forest">
            Gateway Settlement Split
          </h2>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-farm-cream border border-farm-border flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-farm-forest">Paystack</p>
                <p className="text-xs text-farm-slate">
                  {paystackCount} verified transaction
                  {paystackCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="font-serif text-xl font-bold text-farm-forest tabular-nums">
                {formatKoboToNaira(paystackKobo)}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-farm-cream border border-farm-border flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-farm-forest">Flutterwave</p>
                <p className="text-xs text-farm-slate">
                  {flutterwaveCount} verified transaction
                  {flutterwaveCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="font-serif text-xl font-bold text-farm-forest tabular-nums">
                {formatKoboToNaira(flutterwaveKobo)}
              </span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-white border border-farm-border overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-farm-border">
            <h2 className="font-serif text-xl font-semibold text-farm-forest">
              Product Demand Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-farm-cream/75 border-b border-farm-border text-xs text-farm-slate">
                  <th className="py-3 px-4 font-semibold">Box / Produce Pack</th>
                  <th className="py-3 px-4 font-semibold text-right">Units</th>
                  <th className="py-3 px-4 font-semibold text-right">
                    Locked Sales
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-farm-border">
                {productDemand.map((row) => (
                  <tr key={row.name}>
                    <td className="py-3 px-4 font-semibold text-farm-forest">
                      {row.name}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-farm-charcoal tabular-nums">
                      {row.units}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-farm-emerald tabular-nums">
                      {formatKoboToNaira(row.revenueKobo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Partial Refunds Audit Trail */}
      <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-farm-border flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-farm-forest flex items-center gap-2">
            <RotateCcw
              className="w-4 h-4 text-farm-terracotta"
              aria-hidden="true"
            />
            <span>Logged Partial Refunds ({refundLogs.length})</span>
          </h2>
          <Link
            href="/admin/payments"
            className="text-xs font-bold text-farm-emerald hover:underline"
          >
            Open Payments
          </Link>
        </div>

        {refundLogs.length === 0 ? (
          <div className="p-6 text-xs sm:text-sm text-farm-slate">
            No partial refunds recorded for this cycle. Any unavailable-item
            refunds logged from Orders or Payments appear here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-farm-cream/75 border-b border-farm-border text-xs text-farm-slate">
                  <th className="py-3 px-4 font-semibold">Order</th>
                  <th className="py-3 px-4 font-semibold">Reason</th>
                  <th className="py-3 px-4 font-semibold">Logged By</th>
                  <th className="py-3 px-4 font-semibold text-right">
                    Refunded
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-farm-border">
                {refundLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-4 font-bold text-farm-forest tabular-nums">
                      <Link
                        href={`/admin/payments?ref=${encodeURIComponent(log.orderRef)}`}
                        className="hover:underline"
                      >
                        #{log.orderRef}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-farm-charcoal">
                      {log.reason}
                    </td>
                    <td className="py-3 px-4 text-farm-slate">
                      {log.loggedBy}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-farm-terracotta tabular-nums">
                      -{formatKoboToNaira(log.amountKobo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
