"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { formatKoboToNaira } from "@/lib/format";

interface OrderConfirmationClientProps {
  orderRef: string;
}

function formatIssuedDateWAT(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Confirmed";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(date);
}

export function OrderConfirmationClient({
  orderRef,
}: OrderConfirmationClientProps) {
  const [hydrated, setHydrated] = useState(false);
  const [copied, setCopied] = useState(false);
  const orders = useAuthStore((s) => s.orders);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-dvh bg-farm-cream flex items-center justify-center p-6">
        <div className="w-full max-w-[540px] h-[620px] rounded-3xl bg-white border border-farm-border animate-pulse" />
      </div>
    );
  }

  const decodedRef = decodeURIComponent(orderRef).replace(/^#/, "");
  const order = orders.find((o) => o.orderRef === decodedRef) || orders[0];

  if (!order) {
    return (
      <div className="min-h-dvh bg-farm-cream flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl bg-white border border-farm-border shadow-editorial p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-semibold text-farm-forest">
            Receipt Not Found
          </h1>
          <p className="text-sm text-farm-slate leading-relaxed">
            We could not find order{" "}
            <strong className="font-mono text-farm-forest">
              #{decodedRef}
            </strong>
            . Check your dashboard order history or return to the storefront.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Link
              href="/dashboard/orders"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-farm-forest text-white text-sm font-bold"
            >
              Order History
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-farm-forest text-sm font-bold"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isMonthly = order.planType === "FOUR_WEEK_MONTHLY";
  const dropsCount = order.fulfilmentInstances.length;

  function handleCopyRef() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(order.orderRef).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="min-h-dvh bg-farm-cream py-6 sm:py-10 px-4 print:bg-white print:py-0">
      <div className="max-w-[560px] mx-auto space-y-5">
        {/* Minimal Top Utility Bar (Hidden when Printing) */}
        <div className="no-print flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-farm-border hover:border-farm-sage text-xs font-bold text-farm-forest transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-farm-emerald" />
            <span>Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-farm-border hover:border-farm-sage text-xs font-bold text-farm-forest transition-colors shadow-2xs"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-farm-emerald" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-farm-slate" />
                  <span>Copy Ref</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-farm-forest hover:bg-farm-emerald text-white text-xs font-bold transition-colors shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* STANDALONE PAPER RECEIPT CARD */}
        <article className="relative rounded-[1.75rem] bg-white border border-farm-border shadow-xl overflow-hidden print:shadow-none print:border-0 print:rounded-none">
          {/* Thin Deep Forest Top Edge */}
          <div className="h-2 bg-farm-hero" />

          {/* Section 1: Centered Payment Success & Total Paid */}
          <header className="px-6 sm:px-8 pt-8 pb-7 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-farm-mist border border-farm-sage/30 text-farm-emerald mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-farm-emerald">
                Payment Successful
              </p>
              <h1 className="font-serif text-4xl font-bold text-farm-forest tabular-nums leading-tight">
                {formatKoboToNaira(order.totalPaidKobo)}
              </h1>
              <p className="text-xs text-farm-slate">
                Receipt sent to{" "}
                <strong className="text-farm-forest">{order.buyerEmail}</strong>
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-farm-cream border border-farm-border text-[11px] text-farm-slate">
              <span className="font-mono font-bold text-farm-forest">
                #{order.orderRef}
              </span>
              <span>&bull;</span>
              <span>{formatIssuedDateWAT(order.createdAt)} WAT</span>
            </div>
          </header>

          {/* Perforated Ticket Divider */}
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="no-print -ml-3 w-6 h-6 rounded-full bg-farm-cream border-r border-farm-border shrink-0"
            />
            <div className="flex-1 border-t-2 border-dashed border-farm-border" />
            <span
              aria-hidden="true"
              className="no-print -mr-3 w-6 h-6 rounded-full bg-farm-cream border-l border-farm-border shrink-0"
            />
          </div>

          {/* Section 2: Clean Key-Value Transaction & Delivery Details */}
          <section className="px-6 sm:px-8 py-6 space-y-3 text-xs sm:text-[13px]">
            <div className="flex items-start justify-between gap-4">
              <span className="text-farm-slate shrink-0">Merchant</span>
              <span className="font-bold text-farm-forest text-right">
                Farm Rich Food Mart (Abuja)
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <span className="text-farm-slate shrink-0">Payment Method</span>
              <span className="font-semibold text-farm-charcoal text-right">
                {order.gateway === "PAYSTACK" ? "Paystack" : "Flutterwave"}{" "}
                <span className="font-mono text-[11px] text-farm-slate">
                  ({order.gatewayRef})
                </span>
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <span className="text-farm-slate shrink-0">Plan</span>
              <span className="font-semibold text-farm-charcoal text-right">
                {isMonthly
                  ? "4-Week Monthly Subscription (-8%)"
                  : "1-Week One-Time Delivery"}
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <span className="text-farm-slate shrink-0">Delivery Window</span>
              <span className="font-semibold text-farm-charcoal text-right">
                {order.slotLabel}
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <span className="text-farm-slate shrink-0">
                {order.isGift ? "Gift Recipient" : "Customer"}
              </span>
              <span className="font-semibold text-farm-charcoal text-right">
                {order.isGift && order.recipientName
                  ? `${order.recipientName} (${order.recipientPhone})`
                  : `${order.buyerName} (${order.buyerPhone})`}
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <span className="text-farm-slate shrink-0">Deliver To</span>
              <span className="font-semibold text-farm-charcoal text-right max-w-[65%] leading-snug">
                {order.streetAddress}, {order.zoneName}
                {order.landmark ? ` (${order.landmark})` : ""}
              </span>
            </div>

            {order.gatePassNote && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-farm-slate shrink-0">Gate Note</span>
                <span className="text-farm-charcoal text-right max-w-[65%]">
                  {order.gatePassNote}
                </span>
              </div>
            )}

            <div className="flex items-start justify-between gap-4">
              <span className="text-farm-slate shrink-0">
                Substitution Rule
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-farm-emerald text-right">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {order.substitutionPreference === "CALL_APPROVE"
                    ? "Call to Approve Swap"
                    : "Auto-Refund Missing Item"}
                </span>
              </span>
            </div>

            {order.isGift && order.giftNote && (
              <div className="mt-2 p-3 rounded-xl bg-farm-mist/70 border border-farm-sage/25 flex items-start gap-2.5 text-xs text-farm-forest">
                <Gift className="w-4 h-4 text-farm-emerald shrink-0 mt-0.5" />
                <p className="italic leading-relaxed">
                  &ldquo;{order.giftNote}&rdquo;
                </p>
              </div>
            )}
          </section>

          {/* Perforated Ticket Divider */}
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="no-print -ml-3 w-6 h-6 rounded-full bg-farm-cream border-r border-farm-border shrink-0"
            />
            <div className="flex-1 border-t-2 border-dashed border-farm-border" />
            <span
              aria-hidden="true"
              className="no-print -mr-3 w-6 h-6 rounded-full bg-farm-cream border-l border-farm-border shrink-0"
            />
          </div>

          {/* Section 3: Itemized Receipt Breakdown & Totals */}
          <section className="px-6 sm:px-8 py-6 space-y-4">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-farm-slate block">
              Items Purchased
            </span>

            <div className="space-y-3">
              {order.items.map((item) => {
                const lineTotal = item.lockedUnitPriceKobo * item.quantity;
                const scheduleTag =
                  item.type === "box"
                    ? isMonthly
                      ? "4 weekly drops"
                      : "Single drop"
                    : item.addonFrequency === "ALL_FOUR_WEEKS"
                      ? "All 4 weeks (4x)"
                      : "Week 1 only (1x)";

                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-farm-forest leading-snug">
                        {item.quantity}x {item.productNameSnapshot}
                      </p>
                      <p className="text-[11px] text-farm-slate mt-0.5">
                        {scheduleTag}
                        {item.addons && item.addons.length > 0
                          ? ` • + ${item.addons.map((a) => a.name).join(", ")}`
                          : ""}
                      </p>
                    </div>
                    <span className="font-bold text-farm-forest tabular-nums shrink-0">
                      {formatKoboToNaira(lineTotal)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Totals Block */}
            <div className="pt-4 border-t border-farm-border space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-farm-slate">
                <span>Subtotal</span>
                <span className="font-semibold text-farm-charcoal tabular-nums">
                  {formatKoboToNaira(order.subtotalKobo)}
                </span>
              </div>
              <div className="flex items-center justify-between text-farm-slate">
                <span>
                  Abuja Delivery ({order.zoneName}, {dropsCount} drop
                  {dropsCount > 1 ? "s" : ""})
                </span>
                <span className="font-semibold text-farm-charcoal tabular-nums">
                  {formatKoboToNaira(order.deliveryFeeKobo)}
                </span>
              </div>
              {order.discountKobo > 0 && (
                <div className="flex items-center justify-between text-farm-emerald font-semibold">
                  <span>Monthly Plan Savings (-8%)</span>
                  <span className="tabular-nums">
                    -{formatKoboToNaira(order.discountKobo)}
                  </span>
                </div>
              )}
              <div className="pt-3 border-t border-farm-border flex items-baseline justify-between">
                <span className="font-bold text-sm text-farm-forest">
                  Total Paid
                </span>
                <span className="font-serif text-2xl font-bold text-farm-forest tabular-nums">
                  {formatKoboToNaira(order.totalPaidKobo)}
                </span>
              </div>
            </div>
          </section>

          {/* Section 4: Scheduled Delivery Dates Box */}
          <section className="mx-6 sm:mx-8 mb-6 p-4 rounded-2xl bg-farm-cream border border-farm-border space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold uppercase tracking-wider text-farm-forest inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-farm-emerald" />
                <span>Scheduled Deliveries ({dropsCount})</span>
              </span>
              <span className="text-farm-emerald font-semibold">
                Price Locked
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {order.fulfilmentInstances.map((inst) => (
                <div
                  key={inst.id}
                  className="px-3 py-2 rounded-xl bg-white border border-farm-border/80 flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-farm-slate block">
                      Week {inst.weekNumber}
                    </span>
                    <span className="text-xs font-bold text-farm-forest">
                      {inst.scheduledDateLabel}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-farm-mist text-farm-emerald text-[10px] font-bold">
                    {inst.status === "DELIVERED" ? "Done" : "Scheduled"}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Quiet Merchant Stamp Footer */}
          <footer className="px-6 sm:px-8 py-4 bg-farm-cream/70 border-t border-farm-border text-center space-y-1 text-[11px] text-farm-slate">
            <p className="font-semibold text-farm-forest">
              Farm Rich Food Mart &bull; Abuja, FCT
            </p>
            <p>
              orders@farmrichabuja.ng &bull; +234 707 994 9636 &bull; Free slot
              changes before Thu 6:00 PM WAT
            </p>
          </footer>
        </article>

        {/* Bottom Primary CTA (Hidden when Printing) */}
        <div className="no-print flex flex-col sm:flex-row items-center gap-3 pt-1">
          <Link
            href="/dashboard/deliveries"
            className="w-full sm:flex-1 py-3.5 px-5 rounded-2xl bg-farm-cta text-white font-bold text-sm text-center shadow-sm"
          >
            Manage Weekly Deliveries &rarr;
          </Link>
          <Link
            href="/catalogue"
            className="w-full sm:w-auto py-3.5 px-5 rounded-2xl bg-white border border-farm-border text-farm-forest font-bold text-sm text-center hover:border-farm-sage"
          >
            Shop More
          </Link>
        </div>
      </div>
    </div>
  );
}
