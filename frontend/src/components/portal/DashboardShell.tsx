"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CalendarClock,
  Clock,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  ShoppingBag,
  Store,
  UserCog,
  X,
} from "lucide-react";
import {
  getCutoffCountdownParts,
  getNextThursdayCutoffWAT,
} from "@/lib/format";
import { useModalLock } from "@/lib/useModalLock";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { CartDrawer } from "@/components/storefront/CartDrawer";

interface DashboardShellProps {
  children: React.ReactNode;
  serverCutoffIso?: string;
}

interface SidebarNavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact: boolean;
}

const HARVEST_NAV: SidebarNavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  {
    href: "/dashboard/deliveries",
    label: "Weekly Deliveries",
    icon: CalendarClock,
    exact: false,
  },
  {
    href: "/dashboard/orders",
    label: "Order History",
    icon: ReceiptText,
    exact: false,
  },
];

const ACCOUNT_NAV: SidebarNavItem[] = [
  {
    href: "/dashboard/addresses",
    label: "Saved Addresses",
    icon: MapPin,
    exact: false,
  },
  {
    href: "/dashboard/profile",
    label: "Profile & Preferences",
    icon: UserCog,
    exact: false,
  },
];

function getPageHeading(pathname: string): { title: string; subtitle: string } {
  if (pathname.startsWith("/dashboard/deliveries")) {
    return {
      title: "Weekly Deliveries",
      subtitle:
        "Change slots, swap addresses, or pause before Thursday 6:00 PM WAT.",
    };
  }
  if (pathname.startsWith("/dashboard/orders")) {
    return {
      title: "Order History",
      subtitle: "Your receipts, payment history, and quick reorders.",
    };
  }
  if (pathname.startsWith("/dashboard/addresses")) {
    return {
      title: "Saved Addresses",
      subtitle: "Your Abuja drop-off locations and gate instructions.",
    };
  }
  if (pathname.startsWith("/dashboard/profile")) {
    return {
      title: "Profile & Preferences",
      subtitle: "Your contact details, substitution rule, and email alerts.",
    };
  }
  return {
    title: "Overview",
    subtitle: "Your upcoming Abuja harvest and active plans.",
  };
}

export function DashboardShell({
  children,
  serverCutoffIso,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [cutoffLabel, setCutoffLabel] = useState("00d : 00h : 00m");
  const mobileDrawerRef = useRef<HTMLDivElement>(null);

  const user = useAuthStore((s) => s.user);
  const isSignedIn = useAuthStore((s) => s.isSignedIn);
  const orders = useAuthStore((s) => s.orders);
  const savedAddresses = useAuthStore((s) => s.savedAddresses);
  const signOut = useAuthStore((s) => s.signOut);

  const cartItems = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const showToast = useCartStore((s) => s.showToast);

  useModalLock({
    isOpen: mobileNavOpen,
    onClose: () => setMobileNavOpen(false),
    containerRef: mobileDrawerRef,
  });

  useEffect(() => {
    setHydrated(true);
    function tick() {
      const target = serverCutoffIso
        ? new Date(serverCutoffIso)
        : getNextThursdayCutoffWAT(new Date());
      const parts = getCutoffCountdownParts(target, new Date());
      setCutoffLabel(`${parts.days}d ${parts.hours}h ${parts.minutes}m`);
    }
    tick();
    const timer = setInterval(tick, 10000);
    return () => clearInterval(timer);
  }, [serverCutoffIso]);

  if (!hydrated) {
    return (
      <div className="min-h-dvh bg-farm-cream flex items-center justify-center p-6">
        <div className="w-full max-w-5xl h-96 rounded-3xl bg-white border border-farm-border animate-pulse" />
      </div>
    );
  }

  if (!isSignedIn || !user) {
    return (
      <div className="min-h-dvh bg-farm-cream flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl bg-white border border-farm-border shadow-editorial p-8 text-center space-y-5">
          <span className="inline-flex px-3 py-1 rounded-full bg-farm-mist text-farm-emerald text-xs font-bold uppercase tracking-wider">
            Subscriber Dashboard
          </span>
          <h1 className="font-serif text-3xl font-semibold text-farm-forest">
            Sign in to open your dashboard
          </h1>
          <p className="text-sm text-farm-slate leading-relaxed">
            Manage your weekly Abuja harvest deliveries, pause upcoming drops
            before Thursday 6:00 PM WAT, and view locked receipts.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href={`/login?redirect=${encodeURIComponent(pathname || "/dashboard")}`}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-farm-cta text-white text-sm font-bold"
            >
              Sign In
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-farm-cream border border-farm-border text-farm-forest text-sm font-bold hover:border-farm-sage"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeUser = user;
  const upcomingDeliveriesCount = orders.reduce(
    (sum, ord) =>
      sum +
      ord.fulfilmentInstances.filter((i) => i.status === "SCHEDULED").length,
    0
  );
  const cartQty = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const heading = getPageHeading(pathname);

  function handleSignOut() {
    setMobileNavOpen(false);
    signOut();
    showToast("Signed out of your Farm Rich Dashboard.");
    router.push("/");
  }

  function getBadgeCount(href: string): number | null {
    if (href === "/dashboard/deliveries" && upcomingDeliveriesCount > 0) {
      return upcomingDeliveriesCount;
    }
    if (href === "/dashboard/orders" && orders.length > 0) {
      return orders.length;
    }
    if (href === "/dashboard/addresses" && savedAddresses.length > 0) {
      return savedAddresses.length;
    }
    return null;
  }

  function renderNavGroup(
    title: string,
    items: SidebarNavItem[],
    isCompact: boolean
  ) {
    return (
      <div className="space-y-1">
        {!isCompact ? (
          <p className="px-3 pb-1 text-[11px] font-medium text-farm-cream/50">
            {title}
          </p>
        ) : (
          <div className="mx-3 my-2 border-t border-white/10" />
        )}

        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          const badge = getBadgeCount(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={isCompact ? item.label : undefined}
              onClick={() => setMobileNavOpen(false)}
              className={`group relative flex items-center min-h-[44px] ${
                isCompact ? "justify-center px-2" : "justify-between px-3"
              } py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                active
                  ? "bg-farm-forest text-white shadow-xs border border-white/10"
                  : "text-farm-cream/75 hover:bg-white/[0.07] hover:text-white border border-transparent"
              }`}
            >
              {/* Active left accent pill */}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-farm-turmeric"
                />
              )}

              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  aria-hidden="true"
                  className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                    active
                      ? "text-farm-turmeric"
                      : "text-farm-cream/60 group-hover:text-farm-turmeric"
                  }`}
                />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </span>

              {!isCompact && badge !== null && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                    active
                      ? "bg-farm-turmeric text-farm-deep"
                      : "bg-white/10 text-farm-cream/90"
                  }`}
                >
                  {badge}
                </span>
              )}

              {isCompact && badge !== null && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-farm-turmeric"
                />
              )}
            </Link>
          );
        })}
      </div>
    );
  }

  function renderSidebarBody(isCompact: boolean, isMobileDrawer: boolean) {
    return (
      <div className="flex flex-col h-full justify-between gap-5">
        {/* Top Brand + Collapse Control */}
        <div className="space-y-6">
          <div
            className={`flex items-center ${
              isCompact ? "justify-center" : "justify-between"
            } gap-2 px-1`}
          >
            <Link
              href="/"
              title="Farm Rich Storefront"
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-9 h-9 rounded-xl bg-farm-forest border border-white/15 flex items-center justify-center shrink-0 shadow-sm">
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
              {!isCompact && (
                <div className="min-w-0">
                  <span className="font-serif text-lg font-bold text-white block leading-none truncate">
                    Farm Rich
                  </span>
                  <span className="text-[11px] text-farm-turmeric/90 font-medium block mt-1">
                    Abuja Harvest Portal
                  </span>
                </div>
              )}
            </Link>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close dashboard navigation"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-farm-cream/70 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            ) : !isCompact ? (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-farm-cream/60 hover:text-white hover:bg-white/10 transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {!isMobileDrawer && isCompact && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="mx-auto flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/15 text-farm-cream/75 hover:text-white transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          {/* Grouped Navigation */}
          <nav aria-label="Dashboard navigation" className="space-y-5">
            {renderNavGroup("Harvest", HARVEST_NAV, isCompact)}
            {renderNavGroup("Account", ACCOUNT_NAV, isCompact)}
          </nav>
        </div>

        {/* Bottom Section: Live Cut-Off Status + Storefront Link + Member Footer */}
        <div className="space-y-3">
          {/* Live Cut-Off Mini Widget (Expanded Only) */}
          {!isCompact && (
            <div className="p-3.5 rounded-2xl bg-farm-forest/65 border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-farm-turmeric">
                  <span className="w-1.5 h-1.5 rounded-full bg-farm-turmeric" />
                  <span>Weekly cut-off</span>
                </span>
                <Clock className="w-3.5 h-3.5 text-farm-cream/55" />
              </div>
              <p className="font-serif text-lg font-semibold text-white tabular-nums tracking-tight">
                {cutoffLabel}
              </p>
              <p className="text-[11px] text-farm-cream/65 leading-snug">
                Free edits &amp; pauses until Thu 6:00 PM WAT.
              </p>
            </div>
          )}

          {/* Quiet Storefront Return Link */}
          <Link
            href="/"
            title={isCompact ? "Back to Storefront" : undefined}
            onClick={() => setMobileNavOpen(false)}
            className={`flex items-center ${
              isCompact ? "justify-center px-2" : "justify-between px-3"
            } py-2 rounded-xl text-xs font-medium text-farm-cream/75 hover:text-white hover:bg-white/[0.06] transition-colors`}
          >
            <span className="flex items-center gap-2.5">
              <Store className="w-4 h-4 text-farm-cream/60 shrink-0" />
              {!isCompact && <span>Storefront home</span>}
            </span>
            {!isCompact && (
              <ArrowUpRight className="w-3.5 h-3.5 text-farm-cream/50" />
            )}
          </Link>

          {/* Anchored Member Footer Card */}
          <div
            className={`pt-3 border-t border-white/10 flex items-center ${
              isCompact ? "flex-col gap-2" : "justify-between gap-2"
            }`}
          >
            <Link
              href="/dashboard/profile"
              title={
                isCompact
                  ? `${activeUser.fullName} (${activeUser.email})`
                  : undefined
              }
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center gap-2.5 min-w-0 group"
            >
              <div className="w-9 h-9 rounded-xl bg-farm-turmeric text-farm-deep font-serif font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                {activeUser.initials}
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white group-hover:text-farm-turmeric transition-colors truncate">
                    {activeUser.fullName}
                  </p>
                  <p className="text-[11px] text-farm-cream/60 truncate">
                    {activeUser.email}
                  </p>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-farm-cream/65 hover:text-white hover:bg-farm-terracotta/80 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-farm-cream flex">
      {/* Skip to Main Content for Keyboard Navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-farm-forest focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Fixed Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex lg:flex-col shrink-0 bg-farm-deep text-farm-cream sticky top-0 h-dvh border-r border-white/10 transition-all duration-300 ${
          collapsed ? "lg:w-[78px] p-3" : "lg:w-64 xl:w-[272px] p-4"
        }`}
      >
        {renderSidebarBody(collapsed, false)}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden flex bg-farm-deep/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation drawer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <div
            ref={mobileDrawerRef}
            tabIndex={-1}
            className="w-72 max-w-[85vw] bg-farm-deep text-farm-cream p-5 h-dvh shadow-2xl overflow-y-auto focus:outline-none"
          >
            {renderSidebarBody(false, true)}
          </div>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Dashboard Top Bar */}
        <header className="no-print sticky top-0 z-30 glass-nav border-b border-farm-border px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open dashboard menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white border border-farm-border text-farm-forest shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-xl font-semibold text-farm-forest truncate leading-tight">
                {heading.title}
              </h1>
              <p className="hidden sm:block text-xs text-farm-slate truncate">
                {heading.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Compact Cut-Off Pill (visible when sidebar is collapsed or on tablet) */}
            <div
              className={`items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-mist border border-farm-sage/30 text-xs font-semibold text-farm-forest ${
                collapsed ? "hidden sm:inline-flex" : "hidden sm:inline-flex lg:hidden"
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-farm-terracotta" />
              <span className="font-mono font-bold tabular-nums">
                {cutoffLabel}
              </span>
            </div>

            {/* Basket Drawer Trigger */}
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open Harvest Basket"
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-white border border-farm-border text-farm-forest hover:border-farm-sage text-xs font-bold shadow-2xs transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-farm-emerald" aria-hidden="true" />
              <span className="hidden sm:inline">Basket</span>
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold bg-farm-forest text-white tabular-nums">
                {cartQty}
              </span>
            </button>

            {/* Primary Order CTA */}
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 sm:px-4 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Order Box</span>
            </Link>
          </div>
        </header>

        {/* Dashboard Page Body */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 focus:outline-none"
        >
          {children}
        </main>
      </div>

      <CartDrawer />
    </div>
  );
}
