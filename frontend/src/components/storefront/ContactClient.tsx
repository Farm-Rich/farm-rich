"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { normalizeNigerianPhone } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

type ContactTopic =
  | "ORDER_DELIVERY"
  | "PRODUCE_FEEDBACK"
  | "ZONE_REQUEST"
  | "BULK_ESTATE"
  | "GENERAL";

const TOPIC_OPTIONS: {
  value: ContactTopic;
  shortLabel: string;
  placeholder: string;
}[] = [
  {
    value: "ORDER_DELIVERY",
    shortLabel: "Order & Delivery",
    placeholder:
      "Ask about delivery timing, estate gate pass instructions, or changing a slot...",
  },
  {
    value: "PRODUCE_FEEDBACK",
    shortLabel: "Box Feedback",
    placeholder:
      "Tell us how your produce box arrived, what you loved, or anything we can improve...",
  },
  {
    value: "ZONE_REQUEST",
    shortLabel: "New Abuja Zone",
    placeholder:
      "Share your Abuja neighbourhood or estate name so we can prioritize expanding there...",
  },
  {
    value: "BULK_ESTATE",
    shortLabel: "Bulk / Office",
    placeholder:
      "Share your estimated box count, preferred delivery day, and Abuja location...",
  },
  {
    value: "GENERAL",
    shortLabel: "General",
    placeholder: "Write your question or suggestion for our Abuja team...",
  },
];

const MAX_MESSAGE_LENGTH = 1000;

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export function ContactClient() {
  const isSignedIn = useAuthStore((s) => s.isSignedIn);
  const user = useAuthStore((s) => s.user);
  const userOrders = useAuthStore((s) => s.orders);
  const showToast = useCartStore((s) => s.showToast);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState<ContactTopic>("ORDER_DELIVERY");
  const [orderRef, setOrderRef] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedTicketRef, setSubmittedTicketRef] = useState<string | null>(
    null
  );
  const [copiedTicket, setCopiedTicket] = useState(false);

  const prefilledRef = useRef(false);
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null);

  const activeTopicMeta =
    TOPIC_OPTIONS.find((opt) => opt.value === topic) || TOPIC_OPTIONS[0];
  const showOrderRefField =
    topic === "ORDER_DELIVERY" || topic === "PRODUCE_FEEDBACK";

  // Prefill customer details once if signed in
  useEffect(() => {
    if (prefilledRef.current || !isSignedIn || !user) return;
    prefilledRef.current = true;
    setFullName(user.fullName);
    setEmail(user.email);
    setPhone(user.phone.replace(/^\+234\s*/, ""));
  }, [isSignedIn, user]);

  // Move focus to confirmation heading when submission succeeds
  useEffect(() => {
    if (!submittedTicketRef) return;
    const raf = requestAnimationFrame(() => {
      confirmHeadingRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [submittedTicketRef]);

  function clearFieldError(field: keyof FormErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (fullName.trim().length < 2) {
      nextErrors.fullName = "Enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address so we can reply.";
    }
    const cleanPhone = normalizeNigerianPhone(phone);
    if (phone.trim().length > 0 && cleanPhone.replace(/\D/g, "").length < 9) {
      nextErrors.phone = "Enter a valid Nigerian phone number or leave blank.";
    }
    if (message.trim().length < 10) {
      nextErrors.message =
        "Share a bit more detail (at least 10 characters) so our team can help.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstField = Object.keys(nextErrors)[0] as keyof FormErrors;
      const idMap: Record<keyof FormErrors, string> = {
        fullName: "contact-name",
        email: "contact-email",
        phone: "contact-phone",
        message: "contact-message",
      };
      document.getElementById(idMap[firstField])?.focus();
      return;
    }

    const ticketRef = `FR-MSG-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setErrors({});
    setCopiedTicket(false);
    setSubmittedTicketRef(ticketRef);
    showToast("Message sent. Our Abuja desk will reply by email.");
  }

  function handleCopyTicket() {
    if (!submittedTicketRef) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(submittedTicketRef).catch(() => {});
    }
    setCopiedTicket(true);
    setTimeout(() => setCopiedTicket(false), 1800);
    showToast(`Reference ${submittedTicketRef} copied.`);
  }

  function handleResetForm() {
    setSubmittedTicketRef(null);
    setCopiedTicket(false);
    setOrderRef("");
    setMessage("");
    setErrors({});
  }

  return (
    <div className="bg-farm-cream py-10 sm:py-16 lg:py-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Calm Editorial Intro & Direct Contact Ledger on Warm Cream */}
          <div className="lg:col-span-5 space-y-8 lg:pt-2">
            <header className="space-y-3">
              <h1 className="font-serif text-3xl sm:text-[42px] font-semibold text-farm-forest tracking-tight leading-[1.1]">
                We&rsquo;d love to hear from you.
              </h1>
              <p className="text-sm sm:text-base text-farm-slate leading-relaxed">
                Questions about your harvest box, produce quality feedback, or a
                new Abuja estate request? Our desk responds within one business
                day.
              </p>
            </header>

            {/* Hairline-Divided Contact Directory (no heavy competing dark card) */}
            <dl className="divide-y divide-farm-border border-y border-farm-border text-sm">
              <div className="py-4 flex items-start gap-3.5">
                <Phone
                  className="w-4 h-4 text-farm-emerald shrink-0 mt-1"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-farm-slate">
                    Phone support
                  </dt>
                  <dd className="mt-0.5">
                    <a
                      href="tel:+2347079949636"
                      className="font-semibold text-farm-forest hover:text-farm-emerald transition-colors tabular-nums"
                    >
                      +234 707 994 9636
                    </a>
                  </dd>
                </div>
              </div>

              <div className="py-4 flex items-start gap-3.5">
                <Mail
                  className="w-4 h-4 text-farm-emerald shrink-0 mt-1"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-farm-slate">
                    Email desk
                  </dt>
                  <dd className="mt-0.5">
                    <a
                      href="mailto:orders@farmrichabuja.ng"
                      className="font-semibold text-farm-forest hover:text-farm-emerald transition-colors [overflow-wrap:anywhere]"
                    >
                      orders@farmrichabuja.ng
                    </a>
                  </dd>
                </div>
              </div>

              <div className="py-4 flex items-start gap-3.5">
                <Clock
                  className="w-4 h-4 text-farm-emerald shrink-0 mt-1"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-farm-slate">
                    Abuja operating hours
                  </dt>
                  <dd className="mt-0.5 font-medium text-farm-charcoal">
                    Monday to Saturday, 8:00 AM to 6:00 PM WAT
                  </dd>
                </div>
              </div>

              <div className="py-4 flex items-start gap-3.5">
                <MapPin
                  className="w-4 h-4 text-farm-emerald shrink-0 mt-1"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-farm-slate">
                    Service area
                  </dt>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium text-farm-charcoal">
                      Abuja, FCT
                    </span>
                    <Link
                      href="/#delivery-zones"
                      className="inline-flex items-center gap-0.5 text-xs font-bold text-farm-emerald hover:underline"
                    >
                      <span>View zones</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </dd>
                </div>
              </div>
            </dl>

            <div className="text-xs text-farm-slate flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Need to pause or reschedule an upcoming box?</span>
              <Link
                href="/dashboard/deliveries"
                className="min-h-[36px] inline-flex items-center gap-1 font-bold text-farm-forest hover:text-farm-emerald hover:underline"
              >
                <span>Manage in My Deliveries</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Column: Single Elevated White Paper Form Surface */}
          <section className="lg:col-span-7 rounded-2xl bg-white border border-farm-border p-6 sm:p-8 shadow-2xs">
            {submittedTicketRef ? (
              <div
                role="status"
                aria-live="polite"
                className="py-8 text-center space-y-5 max-w-md mx-auto"
              >
                <div className="w-12 h-12 rounded-2xl bg-farm-mist text-farm-emerald mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h2
                    ref={confirmHeadingRef}
                    tabIndex={-1}
                    className="font-serif text-2xl sm:text-3xl font-semibold text-farm-forest focus:outline-none"
                  >
                    Message received
                  </h2>
                  <p className="text-sm text-farm-slate leading-relaxed">
                    Thank you,{" "}
                    <strong className="text-farm-forest">{fullName}</strong>. We
                    will reply to{" "}
                    <strong className="text-farm-forest [overflow-wrap:anywhere]">
                      {email}
                    </strong>{" "}
                    within one business day.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-farm-cream border border-farm-border text-xs">
                  <span className="text-farm-slate">Reference:</span>
                  <span className="font-mono font-bold text-farm-forest">
                    {submittedTicketRef}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyTicket}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2 rounded-lg font-semibold text-farm-emerald hover:bg-farm-mist transition-colors cursor-pointer"
                  >
                    {copiedTicket ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-farm-forest text-white text-xs sm:text-sm font-bold hover:bg-farm-emerald transition-colors cursor-pointer"
                  >
                    Send another note
                  </button>
                  <Link
                    href="/catalogue"
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-farm-forest text-xs sm:text-sm font-bold hover:border-farm-emerald transition-colors"
                  >
                    Browse Harvest Boxes
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="space-y-3">
                  <h2 className="font-serif text-2xl font-semibold text-farm-forest">
                    Send a message or feedback
                  </h2>

                  {/* Tactile Topic Selector Pills */}
                  <div
                    role="group"
                    aria-label="Choose a message topic"
                    className="flex flex-wrap gap-2"
                  >
                    {TOPIC_OPTIONS.map((opt) => {
                      const active = topic === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTopic(opt.value)}
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? "bg-farm-forest text-white"
                              : "bg-farm-cream border border-farm-border text-farm-charcoal hover:border-farm-emerald hover:text-farm-forest"
                          }`}
                        >
                          {opt.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-farm-forest mb-1.5"
                    >
                      Full name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      autoComplete="name"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? "contact-name-error" : undefined
                      }
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFieldError("fullName");
                      }}
                      placeholder="Amina Okafor"
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald ${
                        errors.fullName
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                    {errors.fullName && (
                      <p
                        id="contact-name-error"
                        role="alert"
                        className="text-xs font-semibold text-farm-terracotta mt-1"
                      >
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-farm-forest mb-1.5"
                    >
                      Email address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? "contact-email-error" : undefined
                      }
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError("email");
                      }}
                      placeholder="you@example.ng"
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald ${
                        errors.email
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                    {errors.email && (
                      <p
                        id="contact-email-error"
                        role="alert"
                        className="text-xs font-semibold text-farm-terracotta mt-1"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div
                  className={`grid grid-cols-1 ${
                    showOrderRefField ? "sm:grid-cols-2" : ""
                  } gap-4`}
                >
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold text-farm-forest mb-1.5"
                    >
                      Phone number (optional)
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-xl bg-farm-mist border border-r-0 border-farm-border text-xs font-bold text-farm-forest">
                        +234
                      </span>
                      <input
                        id="contact-phone"
                        type="tel"
                        autoComplete="tel-national"
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={
                          errors.phone ? "contact-phone-error" : undefined
                        }
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          clearFieldError("phone");
                        }}
                        placeholder="803 555 0194"
                        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-r-xl bg-farm-cream border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald ${
                          errors.phone
                            ? "border-farm-terracotta"
                            : "border-farm-border"
                        }`}
                      />
                    </div>
                    {errors.phone && (
                      <p
                        id="contact-phone-error"
                        role="alert"
                        className="text-xs font-semibold text-farm-terracotta mt-1"
                      >
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  {showOrderRefField && (
                    <div>
                      <label
                        htmlFor="contact-order-ref"
                        className="block text-xs font-semibold text-farm-forest mb-1.5"
                      >
                        Order reference (optional)
                      </label>
                      <input
                        id="contact-order-ref"
                        type="text"
                        value={orderRef}
                        onChange={(e) => setOrderRef(e.target.value)}
                        placeholder="e.g. FR-2026-9401"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-mono text-farm-charcoal focus:border-farm-emerald"
                      />
                    </div>
                  )}
                </div>

                {showOrderRefField && isSignedIn && userOrders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 -mt-2">
                    <span className="text-[11px] text-farm-slate">
                      Recent orders:
                    </span>
                    {userOrders.slice(0, 3).map((ord) => {
                      const selected = orderRef === ord.orderRef;
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => setOrderRef(ord.orderRef)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                            selected
                              ? "bg-farm-forest text-white"
                              : "bg-farm-mist text-farm-forest hover:bg-farm-emerald hover:text-white"
                          }`}
                        >
                          #{ord.orderRef}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold text-farm-forest"
                    >
                      Message *
                    </label>
                    <span className="text-[11px] text-farm-slate tabular-nums">
                      {message.length} / {MAX_MESSAGE_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    rows={4}
                    maxLength={MAX_MESSAGE_LENGTH}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? "contact-message-error" : undefined
                    }
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      clearFieldError("message");
                    }}
                    placeholder={activeTopicMeta.placeholder}
                    className={`w-full px-3.5 py-3 rounded-xl bg-farm-cream border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald leading-relaxed ${
                      errors.message
                        ? "border-farm-terracotta"
                        : "border-farm-border"
                    }`}
                  />
                  {errors.message && (
                    <p
                      id="contact-message-error"
                      role="alert"
                      className="text-xs font-semibold text-farm-terracotta mt-1"
                    >
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="pt-1 flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-farm-forest hover:bg-farm-emerald text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Send Message</span>
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
