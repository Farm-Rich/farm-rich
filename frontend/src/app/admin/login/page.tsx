"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, UserCheck } from "lucide-react";
import {
  STAFF_ROLE_LABELS,
  useAdminStore,
  type StaffRole,
} from "@/store/useAdminStore";
import { useCartStore } from "@/store/useCartStore";

const STAFF_ROLES: { id: StaffRole; title: string; scope: string }[] = [
  {
    id: "SUPER_ADMIN",
    title: "Super Admin",
    scope: "Full operations, pricing, logistics & revenue access",
  },
  {
    id: "OPS_MANAGER",
    title: "Ops Manager",
    scope: "Orders, catalogue, slots, picking & reports",
  },
  {
    id: "PACKER",
    title: "Packer",
    scope: "Market picking list, packing slips & order prep",
  },
  {
    id: "DISPATCHER",
    title: "Dispatcher",
    scope: "Abuja rider batching & delivery completion status",
  },
];

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/admin";

  const isAuthenticated = useAdminStore((s) => s.isAuthenticated);
  const staff = useAdminStore((s) => s.staff);
  const staffSignIn = useAdminStore((s) => s.staffSignIn);
  const showToast = useCartStore((s) => s.showToast);

  const [hydrated, setHydrated] = useState(false);
  const [email, setEmail] = useState("ops@farmrichabuja.ng");
  const [password, setPassword] = useState("FarmRichOps2026!");
  const [role, setRole] = useState<StaffRole>("SUPER_ADMIN");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && isAuthenticated && staff) {
      const safeTarget = redirectTarget.startsWith("/admin")
        ? redirectTarget
        : "/admin";
      router.replace(safeTarget);
    }
  }, [hydrated, isAuthenticated, staff, redirectTarget, router]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim().includes("@")) {
      setError("Enter a valid Farm Rich staff email address.");
      document.getElementById("admin-email")?.focus();
      return;
    }
    if (password.length < 6) {
      setError("Enter your staff password (minimum 6 characters).");
      document.getElementById("admin-password")?.focus();
      return;
    }
    setError(null);
    const nameFromEmail = email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    staffSignIn({
      fullName:
        email.toLowerCase() === "ops@farmrichabuja.ng"
          ? "Ibrahim Danjuma"
          : nameFromEmail || "Operations Staff",
      email,
      role,
    });
    showToast(`Signed in to Operations Console (${STAFF_ROLE_LABELS[role]}).`);
    const safeTarget = redirectTarget.startsWith("/admin")
      ? redirectTarget
      : "/admin";
    router.push(safeTarget);
  }

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden grid grid-cols-1 lg:grid-cols-2 bg-farm-cream">
      {/* Left Brand Operations Canvas */}
      <aside className="hidden lg:flex bg-farm-deep text-farm-cream p-12 flex-col justify-between border-r border-white/10">
        <Link href="/" className="inline-flex items-center gap-3 self-start">
          <div className="w-10 h-10 rounded-xl bg-farm-forest border border-white/15 flex items-center justify-center">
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
            <span className="font-serif text-xl font-bold text-white block leading-none">
              Farm Rich
            </span>
            <span className="text-xs text-farm-turmeric/90 font-medium block mt-1">
              Abuja Operations Console
            </span>
          </div>
        </Link>

        <div className="space-y-5 max-w-md">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-farm-turmeric text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Role-Based Staff Access</span>
          </span>
          <p className="font-serif text-4xl font-semibold text-white leading-tight">
            Coordinate every Abuja harvest cycle from market buy to estate gate.
          </p>
          <p className="text-sm text-farm-cream/75 leading-relaxed">
            Manage locked Thursday 6:00 PM WAT procurement lists, print itemized
            packing slips with substitution consent, cap delivery windows, and
            dispatch riders by Abuja zone.
          </p>
        </div>

        <p className="text-xs text-farm-cream/55">
          Farm Rich Food Mart Internal Hub, Abuja FCT
        </p>
      </aside>

      {/* Right Login Surface */}
      <main className="flex items-center justify-center p-6 sm:p-10 lg:overflow-y-auto">
        <div className="w-full max-w-[460px] space-y-6">
          <div className="space-y-1.5">
            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-2 text-xs font-bold text-farm-emerald mb-2"
            >
              <span>Back to Farm Rich Storefront</span>
            </Link>
            <h1 className="font-serif text-3xl font-semibold text-farm-forest">
              Staff Sign In
            </h1>
            <p className="text-sm text-farm-slate">
              Sign in with your Farm Rich Abuja operations credentials.
            </p>
          </div>

          {error && (
            <div
              id="admin-login-err"
              role="alert"
              className="p-3.5 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Staff email *
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={Boolean(error && !email.trim().includes("@"))}
                  aria-describedby={error ? "admin-login-err" : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[48px] pl-10 pr-3.5 py-3 rounded-xl bg-white border border-farm-border text-base text-farm-charcoal focus:border-farm-emerald"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Password *
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  aria-invalid={Boolean(error && password.length < 6)}
                  aria-describedby={error ? "admin-login-err" : undefined}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[48px] pl-10 pr-12 py-3 rounded-xl bg-white border border-farm-border text-base text-farm-charcoal focus:border-farm-emerald"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Role Selector (RBAC Preview for MVP 1 Operations Testing) */}
            <div className="space-y-2 pt-1">
              <span className="flex items-center gap-1.5 text-xs font-bold text-farm-forest">
                <UserCheck className="w-3.5 h-3.5 text-farm-emerald" aria-hidden="true" />
                <span>Staff role (RBAC scope)</span>
              </span>
              <div className="grid grid-cols-2 gap-2">
                {STAFF_ROLES.map((item) => {
                  const active = role === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRole(item.id)}
                      className={`p-3 rounded-xl text-left border transition-colors ${
                        active
                          ? "bg-farm-mist border-2 border-farm-emerald"
                          : "bg-white border-farm-border hover:border-farm-sage"
                      }`}
                    >
                      <p className="text-xs font-bold text-farm-forest">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-farm-slate mt-0.5 leading-snug">
                        {item.scope}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] py-3.5 rounded-xl bg-farm-cta text-white font-bold text-sm shadow-sm"
            >
              Open Operations Console
            </button>
          </form>

          <p className="text-xs text-center text-farm-slate">
            Looking for your customer subscription?{" "}
            <Link
              href="/login"
              className="font-bold text-farm-emerald hover:underline"
            >
              Sign in as customer
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-farm-cream flex items-center justify-center p-6">
          <div className="w-full max-w-md h-80 rounded-2xl bg-white border border-farm-border animate-pulse" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
