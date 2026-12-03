# FARM RICH MVP 1 — REPOSITORY ARCHITECTURE & FOLDER CONVENTIONS
**Document Type:** Engineering Architecture & Directory Lock  
**Applies To:** `agy` AI Agent & Engineering Contributors  
**Companion Documents:** `antigravity.md` (Governance Rules), `farm_rich_prd.md` (Product Requirements)

---

## 1. REPOSITORY TOPOLOGY

The Farm Rich MVP 1 codebase is organized into two distinct, cleanly decoupled applications:
* **`frontend/`** — Next.js (App Router) + TypeScript + Tailwind CSS customer storefront, customer account portal, and admin operations console.
* **`backend/`** — Node.js + Express + TypeScript + Prisma ORM **Modular Monolith** REST API & webhook processor.

```text
farm-rich/
├── antigravity.md                 # Mandatory AI agent guardrails & invariants
├── architecture_conventions.md    # Locked directory & module structure (this file)
├── farm_rich_prd.md               # Complete MVP 1 functional & data specification
├── frontend/                      # Next.js App Router application
└── backend/                       # Express + Prisma Modular Monolith API
```

---

## 2. BACKEND ARCHITECTURE — MODULAR MONOLITH (`backend/`)

The backend strictly follows a **Modular Monolithic Architecture**. Every domain capability lives inside its own isolated module under `src/module/`, with shared infrastructure in `src/config/` and `src/shared/`, and a dual-entry bootstrap (`app.ts` vs. `server.ts`) for clean testability.

### 2.1 Locked Backend Directory Tree

```text
backend/
├── prisma/
│   ├── schema.prisma              # Authoritative PostgreSQL schema (Kobo integers, WAT timestamps)
│   ├── migrations/                # Versioned SQL migrations
│   └── seed.ts                    # Initial Abuja zones, delivery slots, and curated boxes
├── src/
│   ├── app.ts                     # Express app configuration (CORS, JSON/rawBody parser, routes, global error handler)
│   ├── server.ts                  # HTTP server entry point (DB connection check, port listener, graceful shutdown)
│   ├── config/
│   │   ├── env.ts                 # Zod-validated environment variables (fails fast on missing secrets)
│   │   ├── prisma.ts              # Singleton PrismaClient instance
│   │   ├── payment.ts             # Paystack & Flutterwave secret keys and webhook verification helpers
│   │   └── mailer.ts              # Transactional email client configuration
│   ├── shared/
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts         # JWT verification & user hydration
│   │   │   ├── rbac.middleware.ts         # Role-Based Access Control (CUSTOMER, SUPER_ADMIN, OPS_MANAGER, PACKER, DISPATCHER)
│   │   │   ├── validate.middleware.ts     # Zod request body/query/params validator
│   │   │   ├── webhook.middleware.ts      # Raw body preservation & HMAC SHA-512 / verif-hash signature check
│   │   │   └── error.middleware.ts        # Centralized structured error responder
│   │   └── utils/
│   │       ├── timezone.util.ts           # Africa/Lagos (WAT) cut-off & weekly cycle date calculator
│   │       ├── currency.util.ts           # Kobo integer math & NGN formatting helpers
│   │       ├── apiResponse.util.ts        # Standardized { success, data, message, meta } envelope
│   │       └── appError.util.ts           # Custom typed operational error class
│   └── module/
│       ├── index.ts               # Central route aggregator mounting all module routers under /api/v1
│       ├── auth/
│       │   ├── auth.types.ts
│       │   ├── auth.service.ts
│       │   ├── auth.controller.ts
│       │   └── auth.route.ts
│       ├── catalogue/             # Curated boxes (FM1-FM4), box items, individual produce & add-ons
│       │   ├── catalogue.types.ts
│       │   ├── catalogue.service.ts
│       │   ├── catalogue.controller.ts
│       │   └── catalogue.route.ts
│       ├── logistics/             # Abuja delivery zones, time windows, slot capacities, Thu 6PM WAT cut-off
│       │   ├── logistics.types.ts
│       │   ├── logistics.service.ts
│       │   ├── logistics.controller.ts
│       │   └── logistics.route.ts
│       ├── orders/                # Checkout calculation, order creation, price lock snapshots & customer orders
│       │   ├── orders.types.ts
│       │   ├── orders.service.ts
│       │   ├── orders.controller.ts
│       │   └── orders.route.ts
│       ├── subscriptions/         # 4-week monthly subscription engine & FulfilmentInstance lifecycle
│       │   ├── subscriptions.types.ts
│       │   ├── subscriptions.service.ts
│       │   ├── subscriptions.controller.ts
│       │   └── subscriptions.route.ts
│       ├── payments/              # Paystack/Flutterwave initialization, idempotent webhooks & refund logs
│       │   ├── payments.types.ts
│       │   ├── payments.service.ts
│       │   ├── payments.controller.ts
│       │   └── payments.route.ts
│       └── operations/            # Admin picking lists, packing slips, rider dispatch & sales reconciliation
│           ├── operations.types.ts
│           ├── operations.service.ts
│           ├── operations.controller.ts
│           └── operations.route.ts
├── .env.example
├── package.json
└── tsconfig.json
```

### 2.2 Mandatory 4-File Module Contract
Every module inside `src/module/<moduleName>/` **must** contain these exact 4 files with strict separation of responsibilities:

1. **`<module>.types.ts`:**
   * Defines TypeScript interfaces, DTOs, and **Zod validation schemas** for request inputs (`CreateOrderInput`, `UpdateSlotInput`, etc.).
   * Contains zero Express or Prisma runtime logic.
2. **`<module>.service.ts`:**
   * Contains **100% of business logic**, Prisma queries, `prisma.$transaction` blocks, Kobo price calculations, and WAT cut-off checks.
   * Must never import `Request` or `Response` from `express`. Throws `AppError` on domain rule violations.
3. **`<module>.controller.ts`:**
   * Thin HTTP adapter layer. Extracts validated `req.body`, `req.params`, `req.query`, and `req.user`, calls the corresponding `<module>.service.ts` method, and returns standardized JSON via `apiResponse.util.ts`.
4. **`<module>.route.ts`:**
   * Instantiates an Express `Router()`, attaches middleware (`authMiddleware`, `rbacMiddleware`, `validateMiddleware`), and binds HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE`) to controller handlers.

### 2.3 Central Router & Entry Files Contract
* **`src/module/index.ts`:** Imports every `<module>.route.ts` and mounts them onto a single master `Router` (e.g., `/auth`, `/catalogue`, `/logistics`, `/orders`, `/subscriptions`, `/payments`, `/operations`).
* **`src/app.ts`:** Creates and exports the configured Express `app` instance (security headers, CORS, JSON parser with `verify` hook saving `req.rawBody` for Paystack/Flutterwave signature verification, `/api/v1` router mount, and `errorMiddleware`). Does **not** call `app.listen()`.
* **`src/server.ts`:** Imports `app` from `./app`, verifies PostgreSQL connectivity via Prisma, starts listening on `env.PORT`, and handles `SIGINT`/`SIGTERM` graceful shutdown.

---

## 3. FRONTEND ARCHITECTURE — NEXT.JS APP ROUTER (`frontend/`)

To keep the Next.js frontend clean, maintainable, and aligned with our approved storefront, customer portal, and admin console, `agy` must follow this standard **Next.js App Router** structure:

```text
frontend/
├── public/
│   └── images/                    # Static brand assets & fallback produce photography
├── src/
│   ├── app/                       # Next.js App Router (Route Groups & Pages)
│   │   ├── layout.tsx             # Root layout (Fraunces + Plus Jakarta Sans fonts, global providers)
│   │   ├── globals.css            # Tailwind directives & Farm Rich CSS custom properties
│   │   ├── (storefront)/          # Public Customer Storefront Route Group
│   │   │   ├── layout.tsx         # Top Thu 6PM WAT cut-off announcement bar, Glassmorphism Navbar & Footer
│   │   │   ├── page.tsx           # Landing / Home Page
│   │   │   ├── catalogue/
│   │   │   │   └── page.tsx       # Curated Boxes (FM1-FM4) & Produce Catalogue
│   │   │   ├── checkout/
│   │   │   │   └── page.tsx       # Scheduled Abuja Checkout & Slot Selector
│   │   │   └── order-confirmation/[orderRef]/
│   │   │       └── page.tsx       # Webhook-verified Receipt & 4-Week Schedule Confirmation
│   │   ├── (portal)/              # Authenticated Customer Account Portal Route Group
│   │   │   ├── login/
│   │   │   │   └── page.tsx       # Customer Sign In / Register / Forgot Password
│   │   │   └── account/
│   │   │       ├── layout.tsx     # Customer Portal sidebar/tabs wrapper
│   │   │       ├── page.tsx       # Overview & Active 4-Week Subscription Tracker
│   │   │       ├── deliveries/
│   │   │       │   └── page.tsx   # Manage Weekly Fulfilment Instances (Pre-Cut-Off Edits)
│   │   │       ├── orders/
│   │   │       │   └── page.tsx   # Order History & Itemized Receipts
│   │   │       └── addresses/
│   │   │           └── page.tsx   # Saved Abuja Delivery Addresses & Gate Notes
│   │   └── admin/                 # Protected Admin & Operations Console
│   │       ├── login/
│   │       │   └── page.tsx       # Staff/Admin Login
│   │       └── (console)/
│   │           ├── layout.tsx     # RBAC-guarded Admin Console sidebar
│   │           ├── page.tsx       # Operations Overview KPIs & Cut-Off Cycle Status
│   │           ├── orders/
│   │           │   └── page.tsx   # Orders Filter & Order Detail Drawer
│   │           ├── catalogue/
│   │           │   └── page.tsx   # Manage Curated Boxes, Box Items & Individual Produce
│   │           ├── logistics/
│   │           │   └── page.tsx   # Abuja Zones, Delivery Slots, Capacities & Cut-Off Rules
│   │           ├── picking-packing/
│   │           │   └── page.tsx   # Consolidated Market Shopping List & Printable Packing Slips
│   │           ├── dispatch/
│   │           │   └── page.tsx   # Rider Assignment & Delivery Completion Status
│   │           └── reports/
│   │               └── page.tsx   # Daily Revenue & Product Demand Reconciliation
│   ├── components/
│   │   ├── ui/                    # Reusable design-system primitives (Button, Badge, Modal, Drawer, Input)
│   │   ├── storefront/            # CountdownBar, SlotCapacityStrip, CuratedBoxCard, BoxCustomizeModal, CartDrawer
│   │   ├── checkout/              # AbujaZoneSelector, GiftRecipientCard, FulfilmentTimeline, PaymentSheet
│   │   ├── portal/                # SubscriptionProgressCard, FulfilmentInstanceRow
│   │   └── admin/                 # ConsolidatedPickingTable, PackingSlipPrintView, RiderAssignModal
│   ├── lib/
│   │   ├── api.ts                 # Typed fetch wrapper communicating with backend /api/v1
│   │   ├── format.ts              # Naira currency formatter & WAT date helpers
│   │   └── validators.ts          # Shared frontend Zod form schemas
│   └── store/
│       ├── useCartStore.ts        # Persisted Harvest Basket state (1-Week vs 4-Week plan, box, add-ons, slot)
│       └── useAuthStore.ts        # Customer & Staff session state
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

### 3.1 Frontend Conventions
* **Route Groups `(storefront)` & `(portal)`:** Parenthesized folders organize layouts cleanly without adding extra segments to public URLs (`/catalogue`, `/checkout`, `/account`).
* **Server vs. Client Components:** Keep pages Server Components where appropriate for fast initial load, and isolate interactive state (`CartDrawer`, `BoxCustomizeModal`, `CountdownBar`) into `'use client'` components under `src/components/`.
* **Zero Direct Database Calls from Frontend:** Next.js never connects directly to PostgreSQL; all data mutations and reads go through `src/lib/api.ts` to the Express backend (`/api/v1`).