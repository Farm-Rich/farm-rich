# Farm Rich Frontend

Next.js 15 (App Router) + TypeScript (Strict Mode) + Tailwind CSS web application powering the **Farm Rich Food Mart** public storefront, standalone checkout receipt, authentication flow, logged-in subscriber dashboard, and RBAC Admin & Operations Console.

---

## Tech Stack

- **Framework:** Next.js 15.2 (App Router) + React 19
- **Language:** TypeScript 5.7 (`strict: true`)
- **Styling:** Tailwind CSS 3.4 with custom Luxury Organic Editorial tokens
- **Fonts:** `Fraunces` (editorial headings) + `Plus Jakarta Sans` (body & UI) via `next/font/google`
- **State Management:** Zustand 5 (`persist` middleware for cart and customer session)
- **Validation:** Zod 3.24
- **Icons:** Lucide React

---

## Routes

### Public Storefront (`src/app/(storefront)/`)
- `/` : Landing page with live Abuja delivery window capacity strip, 3-step How It Works, featured curated boxes, 3-pillar commitment banner, Abuja testimonials marquee, zone selector + coverage checker, and FAQ accordion.
- `/catalogue` : Curated boxes (`FM1` to `FM4`) with interactive `Customize` modal (add-on frequency `1x` vs `4x`), sticky category/search/sort bar, and individual fresh produce packs.
- `/checkout` : Guest or signed-in Abuja checkout with saved address quick-fill, optional gift recipient flow, Abuja zone fee selector, live delivery window picker, 4-week fulfilment preview, substitution preference, Paystack/Flutterwave selector, and validation.

### Standalone Pages
- `/login` : Full-viewport 50/50 split Sign In / Create Account / Forgot Password page supporting `?redirect=` return paths.
- `/order-confirmation/[orderRef]` : Standalone printable paper-style receipt with copyable reference, itemized locked prices, and scheduled delivery dates.

### Subscriber Dashboard (`src/app/(portal)/dashboard/`)
- `/dashboard` : Calm overview featuring the **Next Harvest Ticket** (or starter boxes for new accounts), active harvest plans, and a hairline-divided default address & swap rule bar.
- `/dashboard/deliveries` : Weekly delivery schedule with 4-stage milestone stepper (`Scheduled`, `Packed`, `Out for Delivery`, `Delivered`), pre-cut-off Pause/Resume, and inline slot/address editor with 1-click saved address fill.
- `/dashboard/orders` : Searchable, filterable order history with expandable delivery/price breakdowns, 1-click reorder, and receipt links.
- `/dashboard/addresses` : Abuja saved addresses manager with Create/Edit modal, default selection, 2-step delete confirmation, and collapsible Abuja zone fee reference.
- `/dashboard/profile` : Read-only personal details with explicit **Edit Profile** mode, instant-save seasonal substitution rule, MVP 1 email notification switches, and password reset trigger.

> Legacy `/account/*` routes redirect cleanly to their `/dashboard/*` equivalents.

### Admin & Operations Console (`src/app/admin/`)
- `/admin/login` : Standalone RBAC staff login (`Super Admin`, `Ops Manager`, `Packer`, `Dispatcher`).
- `/admin` : Role-aware Operations Overview with live Abuja slot utilization, active cycle drops, and reconciled inflow summary.
- `/admin/orders` : Searchable order ledger with `?ref=` deep-links, focus-trapped Order Detail drawer, confirmation-gated weekly fulfilment status edits, and partial refund logging.
- `/admin/picking-packing` : Consolidated Market Shopping List (with 2-step reset guard) and interactive printable Packing Slips with explicit **Edit Packing** mode and automatic order-packed sync.
- `/admin/dispatch` : Abuja zone batch dispatch with persisted rider fleet CRUD, workload counts, 2-step batch dispatch, and explicit **Edit Status -> Confirm** per drop.
- `/admin/payments` : Cash inflow statement, Paystack vs Flutterwave settlement split, CSV export, `?ref=` deep-links, and focus-trapped settlement-slip drawer for confirming transfers, flagging/resolving issues, and logging partial refunds.
- `/admin/catalogue` : Curated box (`FM1` to `FM4`) and individual produce CRUD with device multi-image picker (`ImagePickerField`), live comma-formatted Naira pricing, and stock management.
- `/admin/logistics` : Thursday 6:00 PM WAT governance rule, Delivery Windows & Capacity Caps CRUD, and Abuja Launch Zones CRUD.
- `/admin/reports` : Reconciled gross/net revenue ledger, gateway split, product demand summary, partial refund audit trail, and CSV export.

---

## Directory Layout

```text
frontend/src/
├── app/
│   ├── (storefront)/            # Public storefront routes wrapped in StorefrontShell
│   ├── (portal)/                # Standalone /login, /dashboard/*, and /account/* redirects
│   ├── admin/                   # Standalone /admin/login and RBAC /admin/(console)/* pages
│   ├── order-confirmation/      # Standalone printable receipt route
│   ├── globals.css              # Design tokens, focus rings, reduced-motion, print styles
│   ├── layout.tsx               # Root layout with Fraunces & Plus Jakarta Sans
│   └── not-found.tsx            # Custom 404 page
├── components/
│   ├── storefront/              # Navbar, Footer, CountdownBar, CartDrawer, Landing, Catalogue
│   ├── checkout/                # CheckoutClient, AbujaZoneSelector, GiftRecipientCard, PaymentSheet, Receipt
│   ├── portal/                  # DashboardShell, SubscriptionProgressCard, FulfilmentInstanceRow
│   ├── admin/                   # AdminShell, ConsolidatedPickingTable, PackingSlipPrintView, RiderAssignModal, ImagePickerField
│   └── ui/                      # Button, Badge, Input, Modal, FallbackImage, ToastBanner
├── lib/
│   ├── api.ts                   # Typed /api/v1 HTTP client
│   ├── catalogData.ts           # Typed Abuja catalogue, zones, slots, and FAQs (integer Kobo)
│   ├── format.ts                # Kobo-to-Naira formatting, live comma Naira inputs, WAT cut-off countdown, phone normalizer
│   ├── serverData.ts            # Server Component data loaders with graceful fallback
│   ├── useModalLock.ts          # Scroll lock, focus trap, Escape handling, and focus restoration
│   └── validators.ts            # Zod schemas for checkout, auth, and addresses
└── store/
    ├── useCartStore.ts          # Persisted Harvest Basket (integer Kobo subtotal/savings math)
    ├── useAuthStore.ts          # Persisted customer session, orders, addresses, and preferences
    └── useAdminStore.ts         # Persisted RBAC staff console, ops orders, riders, payments, catalogue, and logistics
```

---

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_APP_NAME="Farm Rich Food Mart"
```

When the backend API at `NEXT_PUBLIC_API_URL` is offline during local frontend development, `src/lib/serverData.ts` gracefully falls back to the typed catalogue and Abuja logistics definitions in `src/lib/catalogData.ts`.

---

## Scripts

Run from `frontend/`:

```bash
npm run dev        # Start Next.js development server on http://localhost:3000
npm run typecheck  # Run TypeScript strict check (tsc --noEmit)
npm run lint       # Run Next.js ESLint checks
npm run build      # Create production Next.js build
npm run start      # Serve production build
```

> **Windows PowerShell note:** If PowerShell execution policy blocks `npm`, use `npm.cmd` (e.g., `npm.cmd run dev`, `npm.cmd run typecheck`).

---

## Design & Accessibility Standards

- **Palette Tokens:** Forest `#123524`, Deep Forest `#0D2818`, Emerald `#1F5E3B`, Sage `#4A8B64`, Warm Cream `#FAF9F5`, Mist `#EEF4F0`, Border `#E3E8E4`, Charcoal `#18201C`, Slate `#5A6860`, Terracotta `#C84B31`, Turmeric `#D98A2B`.
- **Accessibility:** Keyboard skip links (`Skip to main content`), `aria-current="page"`, modal/drawer focus traps (`useModalLock`), high-contrast `:focus-visible` outlines, `16px` mobile inputs to prevent iOS Safari auto-zoom, `44px` mobile touch targets, `dvh` viewport sizing, and `prefers-reduced-motion` support.
