"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ReceiptText,
  ShoppingBag,
  UserCog,
  X,
} from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { useAuthStore } from "@/store/useAuthStore";

const NAV_LINKS = [
  { href: "/", label: "Home", match: (p: string) => p === "/" },
  {
    href: "/catalogue",
    label: "Catalogue",
    match: (p: string) => p.startsWith("/catalogue"),
  },
  {
    href: "/#how-it-works",
    label: "How It Works",
    match: () => false,
  },
  {
    href: "/#delivery-zones",
    label: "Abuja Zones",
    match: () => false,
  },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const showToast = useCartStore((s) => s.showToast);

  const isSignedIn = useAuthStore((s) => s.isSignedIn);
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setAccountMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [accountMenuOpen]);

  const loggedIn = hydrated && isSignedIn && Boolean(user);
  const totalQty = hydrated
    ? items.reduce((sum, item) => sum + item.qty, 0)
    : 0;

  function handleSignOut() {
    setAccountMenuOpen(false);
    setMobileOpen(false);
    signOut();
    showToast("Signed out of your Farm Rich account.");
    router.push("/");
  }

  return (
    <header className="no-print sticky top-0 z-40 glass-nav border-b border-farm-forest/10 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-3 group text-left shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-farm-forest flex items-center justify-center text-farm-cream shadow-sm">
            <svg
              className="w-6 h-6 text-farm-turmeric"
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
            <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-farm-forest block leading-none">
              Farm Rich
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-farm-slate font-semibold block mt-1">
              Abuja Food Mart
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-farm-charcoal"
        >
          {NAV_LINKS.map((link) => {
            const active = link.match(pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "text-farm-forest font-bold border-b-2 border-farm-emerald py-1 transition-colors"
                    : "hover:text-farm-emerald py-1 transition-colors"
                }
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {!loggedIn && (
            <Link
              href="/login"
              className="hidden sm:inline-flex text-sm font-semibold text-farm-forest hover:text-farm-emerald px-3 py-2 transition-colors"
            >
              Sign In
            </Link>
          )}

          {/* Basket Button */}
          <button
            type="button"
            onClick={openDrawer}
            className="relative inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-farm-border text-farm-forest hover:border-farm-sage shadow-sm transition-all"
            aria-label="Open Harvest Basket"
          >
            <ShoppingBag className="w-4 h-4 text-farm-emerald" aria-hidden="true" />
            <span className="text-sm font-semibold hidden sm:inline">
              Basket
            </span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold bg-farm-forest text-white tabular-nums">
              {totalQty}
            </span>
          </button>

          {loggedIn && user ? (
            <div ref={dropdownRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-sage text-sm font-semibold text-farm-forest shadow-2xs transition-colors"
              >
                <span className="w-7 h-7 rounded-lg bg-farm-forest text-farm-turmeric text-xs font-bold inline-flex items-center justify-center">
                  {user.initials}
                </span>
                <span className="hidden xl:inline max-w-[110px] truncate">
                  {user.fullName.split(" ")[0]}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-farm-slate transition-transform ${
                    accountMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-farm-border shadow-xl overflow-hidden py-1.5 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-farm-border">
                    <p className="text-xs font-bold text-farm-forest truncate">
                      {user.fullName}
                    </p>
                    <p className="text-[11px] text-farm-slate truncate">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-farm-charcoal hover:bg-farm-mist hover:text-farm-forest"
                  >
                    <LayoutDashboard className="w-4 h-4 text-farm-emerald" />
                    <span>Subscriber Dashboard</span>
                  </Link>
                  <Link
                    href="/dashboard/deliveries"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-farm-charcoal hover:bg-farm-mist hover:text-farm-forest"
                  >
                    <CalendarClock className="w-4 h-4 text-farm-emerald" />
                    <span>Weekly Deliveries</span>
                  </Link>
                  <Link
                    href="/dashboard/orders"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-farm-charcoal hover:bg-farm-mist hover:text-farm-forest"
                  >
                    <ReceiptText className="w-4 h-4 text-farm-emerald" />
                    <span>Order History</span>
                  </Link>
                  <Link
                    href="/dashboard/addresses"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-farm-charcoal hover:bg-farm-mist hover:text-farm-forest"
                  >
                    <MapPin className="w-4 h-4 text-farm-emerald" />
                    <span>Saved Addresses</span>
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-farm-charcoal hover:bg-farm-mist hover:text-farm-forest"
                  >
                    <UserCog className="w-4 h-4 text-farm-emerald" />
                    <span>Profile &amp; Preferences</span>
                  </Link>

                  <div className="mt-1 pt-1 border-t border-farm-border">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-farm-terracotta hover:bg-farm-terracottaTint"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/catalogue"
              className="hidden lg:inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-farm-cta text-white text-sm font-semibold shadow-sm hover:shadow transition-all"
            >
              <span>Start Subscription</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white border border-farm-border text-farm-forest"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-farm-cream border-b border-farm-border px-4 pt-2 pb-6 space-y-2.5">
          {NAV_LINKS.map((link) => {
            const active = link.match(pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`block w-full text-left py-2.5 text-base font-medium transition-colors ${
                  active
                    ? "text-farm-forest font-bold"
                    : "text-farm-charcoal hover:text-farm-emerald"
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {loggedIn && (
            <>
              <Link
                href="/dashboard/addresses"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-left py-2 text-base font-medium text-farm-charcoal hover:text-farm-emerald"
              >
                Saved Addresses
              </Link>
              <Link
                href="/dashboard/profile"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-left py-2 text-base font-medium text-farm-charcoal hover:text-farm-emerald"
              >
                Profile &amp; Preferences
              </Link>
            </>
          )}

          <div className="pt-3 border-t border-farm-border flex flex-col gap-2.5">
            {loggedIn ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-farm-cta text-white font-semibold text-sm text-center"
                >
                  Open Subscriber Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full py-2.5 rounded-xl border border-farm-terracotta/40 text-farm-terracotta font-semibold text-sm text-center"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-2.5 rounded-xl border border-farm-forest text-farm-forest font-semibold text-sm text-center"
                >
                  Sign In to Account
                </Link>
                <Link
                  href="/catalogue"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-farm-cta text-white font-semibold text-sm text-center"
                >
                  Start Subscription
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
