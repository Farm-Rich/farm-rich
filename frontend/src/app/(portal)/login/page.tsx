"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { LoginSchema, RegisterSchema } from "@/lib/validators";
import { normalizeNigerianPhone } from "@/lib/format";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

type AuthTab = "signin" | "register" | "forgot";

function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

function getPasswordStrength(pw: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!pw) return { score: 0, label: "", barClass: "bg-farm-border" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) {
    return { score: 1, label: "Weak", barClass: "bg-farm-terracotta" };
  }
  if (score === 2) {
    return { score: 2, label: "Fair", barClass: "bg-farm-turmeric" };
  }
  if (score === 3) {
    return { score: 3, label: "Good", barClass: "bg-farm-emerald" };
  }
  return { score: 4, label: "Strong", barClass: "bg-farm-forest" };
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = getSafeRedirectPath(searchParams.get("redirect"));
  const returningToCheckout = redirectTarget === "/checkout";

  const signIn = useAuthStore((s) => s.signIn);
  const isSignedIn = useAuthStore((s) => s.isSignedIn);
  const showToast = useCartStore((s) => s.showToast);

  useEffect(() => {
    if (isSignedIn) {
      router.replace(redirectTarget);
    }
  }, [isSignedIn, redirectTarget, router]);

  const [tab, setTab] = useState<AuthTab>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const pwStrength = getPasswordStrength(password);

  function switchTab(next: AuthTab) {
    setTab(next);
    setErrorMsg(null);
    setFieldErrors({});
    setResetSent(false);
    setShowPassword(false);
  }

  function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    const parsed = LoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setErrorMsg(parsed.error.issues[0]?.message || "Invalid credentials.");
      return;
    }
    setFieldErrors({});
    setErrorMsg(null);
    const derivedName = parsed.data.email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
    signIn({
      email: parsed.data.email,
      fullName: derivedName || "Customer",
    });
    showToast(
      returningToCheckout
        ? "Signed in! Returning you to Scheduled Checkout."
        : "Signed in to your Farm Rich Subscriber Portal."
    );
    router.push(redirectTarget);
  }

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const normalizedPhone = normalizeNigerianPhone(phone);
    const parsed = RegisterSchema.safeParse({
      fullName,
      email,
      phone: normalizedPhone,
      password,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setErrorMsg(
        parsed.error.issues[0]?.message || "Please check your inputs."
      );
      return;
    }
    setFieldErrors({});
    setErrorMsg(null);
    signIn({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
    });
    showToast(
      returningToCheckout
        ? "Account created! Returning you to Scheduled Checkout."
        : "Account created! Guest orders matching your email are linked."
    );
    router.push(redirectTarget);
  }

  function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim().includes("@")) {
      setFieldErrors({ email: "Enter a valid email address." });
      setErrorMsg(
        "Enter the email address associated with your Farm Rich orders."
      );
      return;
    }
    setFieldErrors({});
    setErrorMsg(null);
    setResetSent(true);
    showToast(`Password reset email queued for ${email.trim()}.`);
  }

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden grid grid-cols-1 lg:grid-cols-2 bg-farm-cream">
      {/* LEFT HALF: Full-Bleed Editorial Brand Canvas (Desktop) */}
      <aside className="hidden lg:flex relative overflow-hidden bg-farm-hero text-farm-cream p-10 xl:p-14 flex-col justify-between">

        {/* Top Brand Mark */}
        <Link
          href="/"
          className="relative z-10 inline-flex items-center gap-3 self-start group"
        >
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center backdrop-blur-sm">
            <svg
              className="w-5 h-5 text-farm-turmeric"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <div>
            <span className="font-serif text-xl font-bold tracking-tight text-white block leading-none">
              Farm Rich
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-farm-cream/65 font-semibold block mt-1">
              Abuja Food Mart
            </span>
          </div>
        </Link>

        {/* Middle Editorial Copy & Clean Feature List */}
        <div className="relative z-10 max-w-md space-y-8 my-auto">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-farm-turmeric text-[11px] font-bold uppercase tracking-[0.14em]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Abuja Subscriber Portal</span>
            </span>

            <h1 className="font-serif text-4xl xl:text-[42px] font-semibold text-white leading-[1.12]">
              Your weekly Abuja harvest,{" "}
              <span className="italic font-medium text-farm-turmeric">
                always on schedule.
              </span>
            </h1>

            <p className="text-sm text-farm-cream/80 leading-relaxed">
              Manage 4-week curated box deliveries, update your Abuja window
              before Thursday 6:00 PM WAT, and keep locked receipts in one calm
              workspace.
            </p>
          </div>

          <ul className="space-y-4 pt-2 border-t border-white/15">
            <li className="flex items-start gap-3.5">
              <span className="w-8 h-8 rounded-lg bg-white/10 text-farm-turmeric flex items-center justify-center shrink-0 mt-0.5">
                <CalendarCheck className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">
                  Track All 4 Weekly Fulfilment Drops
                </p>
                <p className="text-xs text-farm-cream/70 mt-0.5">
                  Follow every Saturday or Wednesday delivery from sourcing to
                  your gate.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3.5">
              <span className="w-8 h-8 rounded-lg bg-white/10 text-farm-turmeric flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">
                  Free Pre-Cut-Off Slot &amp; Address Edits
                </p>
                <p className="text-xs text-farm-cream/70 mt-0.5">
                  Modify upcoming weeks any time before Thursday 6:00 PM WAT.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3.5">
              <span className="w-8 h-8 rounded-lg bg-white/10 text-farm-turmeric flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">
                  Guest Orders Link Automatically
                </p>
                <p className="text-xs text-farm-cream/70 mt-0.5">
                  Sign up with the email you used at checkout to see past
                  receipts immediately.
                </p>
              </div>
            </li>
          </ul>
        </div>

        {/* Bottom Quiet Copyright */}
        <p className="relative z-10 text-xs text-farm-cream/60">
          &copy; {new Date().getFullYear()} Farm Rich Food Mart (Abuja) &bull;
          Price-Locked Subscriptions
        </p>
      </aside>

      {/* RIGHT HALF: Clean Centered Authentication Surface */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-farm-cream">
        {/* Top Row: Mobile Logo + Back to Storefront */}
        <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
          <Link href="/" className="inline-flex lg:hidden items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-farm-forest flex items-center justify-center">
              <svg
                className="w-4 h-4 text-farm-turmeric"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <span className="font-serif text-lg font-bold text-farm-forest">
              Farm Rich
            </span>
          </Link>

          <Link
            href={returningToCheckout ? "/checkout" : "/"}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-sage text-xs font-bold text-farm-forest transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-farm-emerald" />
            <span>
              {returningToCheckout ? "Back to Checkout" : "Back to Storefront"}
            </span>
          </Link>
        </div>

        {/* Centered Form Surface (Directly on Cream Canvas) */}
        <main className="w-full max-w-[480px] mx-auto my-auto py-4 space-y-6">
            {/* Heading */}
            <div className="space-y-1.5">
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-farm-forest leading-tight">
                {tab === "signin"
                  ? "Sign in to your account"
                  : tab === "register"
                    ? "Create your account"
                    : "Reset your password"}
              </h2>
              <p className="text-sm text-farm-slate">
                {returningToCheckout
                  ? "Continue right back to your Abuja checkout after signing in."
                  : tab === "signin"
                    ? "Welcome back to Farm Rich Food Mart."
                    : tab === "register"
                      ? "Save Abuja addresses and track all 4 weekly drops."
                      : "Enter your email to receive reset instructions."}
              </p>
            </div>

            {/* Tab Switcher */}
            {tab !== "forgot" && (
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-farm-mist border border-farm-border">
                <button
                  type="button"
                  onClick={() => switchTab("signin")}
                  className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                    tab === "signin"
                      ? "bg-farm-forest text-white shadow-xs"
                      : "text-farm-slate hover:text-farm-forest"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("register")}
                  className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                    tab === "register"
                      ? "bg-farm-forest text-white shadow-xs"
                      : "text-farm-slate hover:text-farm-forest"
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
              >
                {errorMsg}
              </div>
            )}

            {/* SIGN IN FORM */}
            {tab === "signin" && (
              <form onSubmit={handleSignIn} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-sm font-bold text-farm-forest mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      aria-invalid={Boolean(fieldErrors.email)}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={`w-full min-h-[48px] pl-10 pr-3.5 py-3.5 rounded-xl bg-white border text-base text-farm-charcoal shadow-2xs focus:border-farm-emerald ${
                        fieldErrors.email
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="text-sm font-bold text-farm-forest"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchTab("forgot")}
                      className="text-xs font-semibold text-farm-emerald hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      aria-invalid={Boolean(fieldErrors.password)}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`w-full min-h-[48px] pl-10 pr-11 py-3.5 rounded-xl bg-white border text-base text-farm-charcoal shadow-2xs focus:border-farm-emerald ${
                        fieldErrors.password
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-farm-slate hover:text-farm-forest"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-5 rounded-xl bg-farm-cta text-white font-bold text-base shadow-md inline-flex items-center justify-center gap-2"
                >
                  <span>
                    {returningToCheckout
                      ? "Sign In & Return to Checkout"
                      : "Sign In"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* REGISTER FORM */}
            {tab === "register" && (
              <form onSubmit={handleRegister} className="space-y-3">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-sm font-bold text-farm-forest mb-1.5"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className={`w-full min-h-[48px] pl-10 pr-3.5 py-3.5 rounded-xl bg-white border text-base text-farm-charcoal shadow-2xs focus:border-farm-emerald ${
                        fieldErrors.fullName
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-sm font-bold text-farm-forest mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-farm-slate absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        aria-invalid={Boolean(fieldErrors.email)}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={`w-full min-h-[48px] pl-9 pr-3 py-3.5 rounded-xl bg-white border text-base text-farm-charcoal shadow-2xs focus:border-farm-emerald ${
                          fieldErrors.email
                            ? "border-farm-terracotta"
                            : "border-farm-border"
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-phone"
                      className="block text-sm font-bold text-farm-forest mb-1.5"
                    >
                      Phone (+234)
                    </label>
                    <div
                      className={`flex min-h-[48px] rounded-xl bg-white border shadow-2xs overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25 ${
                        fieldErrors.phone
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    >
                      <span className="px-2.5 py-3.5 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center gap-1 shrink-0">
                        <Phone className="w-3 h-3 text-farm-emerald" aria-hidden="true" />
                        +234
                      </span>
                      <input
                        id="reg-phone"
                        type="tel"
                        autoComplete="tel-national"
                        value={phone}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        onChange={(e) =>
                          setPhone(normalizeNigerianPhone(e.target.value))
                        }
                        placeholder="803 555 0194"
                        className="w-full px-3 py-3.5 bg-transparent text-base text-farm-charcoal focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-sm font-bold text-farm-forest mb-1.5"
                  >
                    Password (min. 8 characters)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      aria-invalid={Boolean(fieldErrors.password)}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a secure password"
                      className={`w-full min-h-[48px] pl-10 pr-11 py-3.5 rounded-xl bg-white border text-base text-farm-charcoal shadow-2xs focus:border-farm-emerald ${
                        fieldErrors.password
                          ? "border-farm-terracotta"
                          : "border-farm-border"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-farm-slate hover:text-farm-forest"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {password.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="grid grid-cols-4 gap-1 flex-1">
                        {[1, 2, 3, 4].map((level) => (
                          <div
                            key={level}
                            className={`h-1 rounded-full transition-colors ${
                              pwStrength.score >= level
                                ? pwStrength.barClass
                                : "bg-farm-border"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-farm-forest">
                        {pwStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-5 rounded-xl bg-farm-cta text-white font-bold text-base shadow-md inline-flex items-center justify-center gap-2"
                >
                  <span>
                    {returningToCheckout
                      ? "Create Account & Continue"
                      : "Create Account"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {tab === "forgot" && (
              <form onSubmit={handleForgot} className="space-y-3.5">
                {resetSent ? (
                  <div className="p-4 rounded-2xl bg-farm-mist border border-farm-sage/35 text-xs text-farm-forest space-y-2.5">
                    <div className="flex items-center gap-2 font-bold text-farm-emerald">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Reset link sent</span>
                    </div>
                    <p className="text-farm-charcoal leading-relaxed">
                      Check <strong>{email}</strong> for a link to reset your
                      Farm Rich password.
                    </p>
                    <button
                      type="button"
                      onClick={() => switchTab("signin")}
                      className="text-xs font-bold text-farm-emerald hover:underline"
                    >
                      &larr; Return to Sign In
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="forgot-email"
                        className="block text-sm font-bold text-farm-forest mb-1.5"
                      >
                        Registered Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="forgot-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full min-h-[48px] pl-10 pr-3.5 py-3.5 rounded-xl bg-white border border-farm-border text-base shadow-2xs focus:border-farm-emerald"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl bg-farm-cta text-white font-bold text-base shadow-md"
                    >
                      Send Reset Instructions
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab("signin")}
                      className="w-full text-xs font-bold text-farm-emerald hover:underline"
                    >
                      &larr; Back to Sign In
                    </button>
                  </>
                )}
              </form>
            )}

            {/* Quiet Bottom Link */}
            <div className="pt-4 border-t border-farm-border flex items-center justify-between text-sm">
              <span className="text-farm-slate">
                {returningToCheckout
                  ? "Prefer guest checkout?"
                  : "Just exploring?"}
              </span>
              <Link
                href={returningToCheckout ? "/checkout" : "/catalogue"}
                className="font-bold text-farm-emerald hover:text-farm-forest transition-colors"
              >
                {returningToCheckout
                  ? "Continue as Guest →"
                  : "Browse Curated Boxes →"}
              </Link>
            </div>
        </main>

        {/* Mobile-only footnote */}
        <p className="lg:hidden text-center text-[11px] text-farm-slate pt-2">
          &copy; {new Date().getFullYear()} Farm Rich Food Mart (Abuja)
        </p>
        <div className="hidden lg:block h-4 shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-farm-cream flex items-center justify-center p-6">
          <div className="w-full max-w-md h-96 rounded-3xl bg-white border border-farm-border animate-pulse" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
