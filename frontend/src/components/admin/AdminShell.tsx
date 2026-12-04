"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  ClipboardList,
  Clock,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  ShieldAlert,
  Store,
  Truck,
  X,
} from "lucide-react";
import {
  getCutoffCountdownParts,
  getNextThursdayCutoffWAT,
} from "@/lib/format";
import { useModalLock } from "@/lib/useModalLock";
import {
  canRoleAccessRoute,
  STAFF_ROLE_LABELS,
  useAdminStore,
  type StaffRole,
} from "@/store/useAdminStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { ToastBanner } from "@/components/ui/ToastBanner";

interface AdminNavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact: boolean;
}

const OPS_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText, exact: false },
  {
    href: "/admin/picking-packing",
    label: "Picking & Packing",
    icon: ClipboardList,
    exact: false,
  },
  {
    href: "/admin/dispatch",
    label: "Dispatch",
    icon: Truck,
    exact: false,
  },
];

const CONFIG_NAV: AdminNavItem[] = [
  {
    href: "/admin/payments",
    label: "Payments",
    icon: CreditCard,
    exact: false,
  },
  {
    href: "/admin/catalogue",
    label: "Catalogue",
    icon: Package,
    exact: false,
  },
  {
    href: "/admin/logistics",
    label: "Logistics & Cut-Off",
    icon: MapPinned,
    exact: false,
  },
  {
    href: "/admin/reports",
    label: "Reports",
    icon: BarChart3,
    exact: false,
  },
];

function getAdminHeading(pathname: string): { title: string; subtitle: string } {
  if (pathname.startsWith("/admin/orders")) {
    return {
      title: "Orders & Fulfilment",
      subtitle:
        "Filter Abuja orders, inspect customer details, update statuses, and log partial refunds.",
    };
  }
  if (pathname.startsWith("/admin/picking-packing")) {
    return {
      title: "Picking & Packing",
      subtitle:
        "Consolidated market procurement list and printable customer packing slips.",
    };
  }
  if (pathname.startsWith("/admin/dispatch")) {
    return {
      title: "Rider Dispatch",
      subtitle:
        "Assign Abuja riders by zone batch and mark weekly deliveries completed.",
    };
  }
  if (pathname.startsWith("/admin/payments")) {
    return {
      title: "Payments & Cash Inflow",
      subtitle:
        "Track Paystack and Flutterwave inflow, confirm pending transfers, resolve issues, and log partial refunds.",
    };
  }
  if (pathname.startsWith("/admin/catalogue")) {
    return {
      title: "Catalogue & Boxes",
      subtitle:
        "Manage curated boxes (FM1 to FM4), box contents, pricing in Kobo, and stock status.",
    };
  }
  if (pathname.startsWith("/admin/logistics")) {
    return {
      title: "Abuja Logistics & Cut-Off",
      subtitle:
        "Configure Abuja delivery zones, per-drop fees, window capacities, and Thursday 6:00 PM WAT lock.",
    };
  }
  if (pathname.startsWith("/admin/reports")) {
    return {
      title: "Reconciliation & Reports",
      subtitle:
        "Revenue totals, Paystack vs Flutterwave split, and product demand summaries.",
    };
  }
  return {
    title: "Operations Overview",
    subtitle: "Active Abuja harvest cycle metrics, slot utilization, and prep status.",
  };
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cutoffLabel, setCutoffLabel] = useState("00d 00h 00m");
  const mobileDrawerRef = useRef<HTMLDivElement>(null);

  const staff = useAdminStore((s) => s.staff);
  const isAuthenticated = useAdminStore((s) => s.isAuthenticated);
  const opsOrders = useAdminStore((s) => s.opsOrders);
  const paymentExceptions = useAdminStore((s) => s.paymentExceptions);
  const paymentOverrides = useAdminStore((s) => s.paymentOverrides);
  const staffSignOut = useAdminStore((s) => s.staffSignOut);
  const switchRolePreview = useAdminStore((s) => s.switchRolePreview);

  const customerOrders = useAuthStore((s) => s.orders);
  const showToast = useCartStore((s) => s.showToast);

  useModalLock({
    isOpen: mobileNavOpen,
    onClose: () => setMobileNavOpen(false),
    containerRef: mobileDrawerRef,
  });

  useEffect(() => {
    setHydrated(true);
    function tick() {
      const target = getNextThursdayCutoffWAT(new Date());
      const parts = getCutoffCountdownParts(target, new Date());
      setCutoffLabel(`${parts.days}d ${parts.hours}h ${parts.minutes}m`);
    }
    tick();
    const timer = setInterval(tick, 10000);
    return () => clearInterval(timer);
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-dvh bg-farm-cream flex items-center justify-center p-6">
        <div className="w-full max-w-5xl h-96 rounded-2xl bg-white border border-farm-border animate-pulse" />
      </div>
    );
  }

  if (!isAuthenticated || !staff) {
    return (
      <div className="min-h-dvh bg-farm-cream flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-farm-border p-8 text-center space-y-5">
          <span className="inline-flex px-3 py-1 rounded-full bg-farm-mist text-farm-emerald text-xs font-semibold">
            Farm Rich Operations
          </span>
          <h1 className="font-serif text-3xl font-semibold text-farm-forest">
            Staff sign-in required
          </h1>
          <p className="text-sm text-farm-slate leading-relaxed">
            Sign in with your Farm Rich Abuja staff role to manage orders,
            picking sheets, slot capacities, and rider dispatch.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href={`/admin/login?redirect=${encodeURIComponent(pathname || "/admin")}`}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-farm-cta text-white text-sm font-bold"
            >
              Staff Sign In
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-farm-forest text-sm font-bold hover:border-farm-sage"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeStaff = staff;
  const totalOrdersCount = opsOrders.length + customerOrders.length;
  const dispatchReadyCount = [...opsOrders, ...customerOrders].reduce(
    (sum, ord) =>
      sum +
      ord.fulfilmentInstances.filter(
        (i) => i.status === "PACKED" || i.status === "OUT_FOR_DELIVERY"
      ).length,
    0
  );
  const attentionRefs = new Set<string>();
  for (const ord of [...customerOrders, ...opsOrders]) {
    const eff =
      paymentOverrides[ord.orderRef]?.status ||
      (ord.status === "PAID"
        ? "CONFIRMED"
        : ord.status === "REFUNDED"
          ? "REFUNDED"
          : ord.status === "CANCELLED"
            ? "FAILED"
            : "PENDING_VERIFICATION");
    if (
      eff === "PENDING_VERIFICATION" ||
      eff === "DISPUTED" ||
      eff === "FAILED"
    ) {
      attentionRefs.add(ord.orderRef);
    }
  }
  for (const exc of paymentExceptions) {
    if (
      exc.status === "PENDING_VERIFICATION" ||
      exc.status === "DISPUTED" ||
      exc.status === "FAILED"
    ) {
      attentionRefs.add(exc.orderRef);
    }
  }
  const paymentAttentionCount = attentionRefs.size;
  const heading = getAdminHeading(pathname);
  const hasAccess = canRoleAccessRoute(activeStaff.role, pathname);

  function handleSignOut() {
    setMobileNavOpen(false);
    staffSignOut();
    showToast("Signed out of Operations Console.");
    router.push("/admin/login");
  }

  function getBadgeCount(href: string): number | null {
    if (href === "/admin/orders" && totalOrdersCount > 0) {
      return totalOrdersCount;
    }
    if (href === "/admin/dispatch" && dispatchReadyCount > 0) {
      return dispatchReadyCount;
    }
    if (href === "/admin/payments" && paymentAttentionCount > 0) {
      return paymentAttentionCount;
    }
    return null;
  }

  function renderNavGroup(
    title: string,
    items: AdminNavItem[],
    isCompact: boolean
  ) {
    const allowedItems = items.filter((item) =>
      canRoleAccessRoute(activeStaff.role, item.href)
    );
    if (allowedItems.length === 0) return null;

    return (
      <div className="space-y-0.5">
        {!isCompact ? (
          <p className="px-3 pb-1 text-[11px] font-medium text-farm-cream/50">
            {title}
          </p>
        ) : (
          <div className="mx-3 my-2 border-t border-white/10" />
        )}

        {allowedItems.map((item) => {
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
              className={`group relative flex items-center min-h-[40px] ${
                isCompact ? "justify-center px-2" : "justify-between px-3"
              } py-2 rounded-xl text-[13px] font-semibold transition-all ${
                active
                  ? "bg-farm-forest text-white border border-white/10"
                  : "text-farm-cream/75 hover:bg-white/[0.07] hover:text-white border border-transparent"
              }`}
            >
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
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    active
                      ? "bg-farm-turmeric text-farm-deep"
                      : "bg-white/10 text-farm-cream/90"
                  }`}
                >
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    );
  }

  function renderSidebarBody(isCompact: boolean, isMobileDrawer: boolean) {
    return (
      <div className="flex flex-col h-full min-h-0">
        {/* Top Brand + Collapse Header (Pinned) */}
        <div className="shrink-0 space-y-3 pb-4">
          <div
            className={`flex items-center ${
              isCompact ? "justify-center" : "justify-between"
            } gap-2 px-1`}
          >
            <Link
              href="/admin"
              title="Farm Rich Operations Console"
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-9 h-9 rounded-xl bg-farm-forest border border-white/15 flex items-center justify-center shrink-0">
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
                    Operations Console
                  </span>
                </div>
              )}
            </Link>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close admin navigation"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-farm-cream/70 hover:text-white hover:bg-white/10"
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
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Scrollable Middle Navigation */}
        <nav
          aria-label="Admin navigation"
          className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-4 pr-0.5 pb-2"
        >
          {renderNavGroup("Operations", OPS_NAV, isCompact)}
          {renderNavGroup("Management", CONFIG_NAV, isCompact)}
        </nav>

        {/* Pinned Bottom Utility + Staff Profile */}
        <div className="shrink-0 pt-3 mt-1 border-t border-white/10 space-y-2.5">
          {!isCompact && (
            <div className="px-3 py-2.5 rounded-xl bg-farm-forest/65 border border-white/10 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-farm-turmeric">
                  <span className="w-1.5 h-1.5 rounded-full bg-farm-turmeric" />
                  <span>Cycle lock (WAT)</span>
                </span>
                <Clock
                  className="w-3.5 h-3.5 text-farm-cream/55 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-serif text-base font-semibold text-white tabular-nums tracking-tight leading-none">
                  {cutoffLabel}
                </p>
                <p className="text-[11px] text-farm-cream/65 truncate">
                  Thu 6:00 PM
                </p>
              </div>
            </div>
          )}

          <Link
            href="/"
            title={isCompact ? "View Storefront" : undefined}
            onClick={() => setMobileNavOpen(false)}
            className={`flex items-center ${
              isCompact ? "justify-center px-2" : "justify-between px-3"
            } py-2 rounded-xl text-xs font-medium text-farm-cream/75 hover:text-white hover:bg-white/[0.06] transition-colors`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Store
                className="w-4 h-4 text-farm-cream/60 shrink-0"
                aria-hidden="true"
              />
              {!isCompact && <span className="truncate">Public storefront</span>}
            </span>
            {!isCompact && (
              <ArrowUpRight
                className="w-3.5 h-3.5 text-farm-cream/50 shrink-0"
                aria-hidden="true"
              />
            )}
          </Link>

          <div
            className={`pt-2.5 border-t border-white/10 flex items-center ${
              isCompact ? "flex-col gap-2" : "justify-between gap-2"
            }`}
          >
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-farm-turmeric text-farm-deep font-serif font-bold text-sm flex items-center justify-center shrink-0">
                {activeStaff.initials}
              </div>
              {!isCompact && (
                <div className="flex-1 min-w-0">
                  <p
                    title={activeStaff.fullName}
                    className="text-xs font-bold text-white truncate leading-snug"
                  >
                    {activeStaff.fullName}
                  </p>
                  <p className="text-[11px] text-farm-turmeric/90 truncate leading-snug">
                    {STAFF_ROLE_LABELS[activeStaff.role]}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out of Admin Console"
              title="Sign out"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-farm-cream/65 hover:text-white hover:bg-farm-terracotta/80 transition-colors shrink-0"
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
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-farm-forest focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex lg:flex-col shrink-0 bg-farm-deep text-farm-cream sticky top-0 h-dvh overflow-hidden border-r border-white/10 transition-all duration-300 ${
          collapsed ? "lg:w-[78px] p-3" : "lg:w-64 xl:w-[272px] p-4"
        }`}
      >
        {renderSidebarBody(collapsed, false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden flex bg-farm-deep/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <div
            ref={mobileDrawerRef}
            tabIndex={-1}
            className="w-72 max-w-[85vw] bg-farm-deep text-farm-cream p-5 h-dvh overflow-hidden shadow-2xl focus:outline-none"
          >
            {renderSidebarBody(false, true)}
          </div>
        </div>
      )}

      {/* Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 glass-nav border-b border-farm-border px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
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

          {/* Role Switcher (clean RBAC switcher for testing staff permissions) */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="admin-role-switcher" className="sr-only">
              Active staff role
            </label>
            <select
              id="admin-role-switcher"
              value={activeStaff.role}
              onChange={(e) => {
                const nextRole = e.target.value as StaffRole;
                switchRolePreview(nextRole);
                showToast(`Switched view to ${STAFF_ROLE_LABELS[nextRole]}.`);
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald cursor-pointer"
            >
              <option value="SUPER_ADMIN">Role: Super Admin</option>
              <option value="OPS_MANAGER">Role: Ops Manager</option>
              <option value="PACKER">Role: Packer</option>
              <option value="DISPATCHER">Role: Dispatcher</option>
            </select>
          </div>
        </header>

        <main
          id="admin-main-content"
          tabIndex={-1}
          className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 focus:outline-none"
        >
          {hasAccess ? (
            children
          ) : (
            <div className="rounded-2xl bg-white border border-farm-border p-10 text-center space-y-4 max-w-lg mx-auto my-8">
              <div className="w-12 h-12 rounded-2xl bg-farm-terracottaTint text-farm-terracotta mx-auto flex items-center justify-center">
                <ShieldAlert className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-farm-forest">
                Restricted to Operations Management
              </h2>
              <p className="text-sm text-farm-slate leading-relaxed">
                Your current staff role (
                <strong className="text-farm-forest">
                  {STAFF_ROLE_LABELS[activeStaff.role]}
                </strong>
                ) does not have permission to view this section.
              </p>
              <Link
                href="/admin"
                className="inline-flex items-center px-5 py-2.5 rounded-xl bg-farm-forest text-white text-xs font-bold"
              >
                Return to Overview
              </Link>
            </div>
          )}
        </main>
      </div>

      <ToastBanner />
    </div>
  );
}
