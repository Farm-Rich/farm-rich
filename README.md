# Farm Rich Food Mart (Abuja MVP 1)

Demand-led fresh produce e-commerce and 4-week subscription platform serving Abuja, Nigeria.

> **Tagline:** *You plan it. We source it fresh. Every week.*

Orders close every **Thursday at 6:00 PM WAT (`Africa/Lagos`, UTC+1)** so produce is harvested strictly against confirmed demand with zero cold-room leftovers, then delivered across active Abuja zones on **Saturday** and **Wednesday** morning windows.

---

## Repository Structure

```text
farm-rich/
├── frontend/                     # Next.js 15 (App Router) + TypeScript + Tailwind CSS storefront & subscriber portal
├── backend/                      # Express + TypeScript + Prisma + PostgreSQL modular monolith (upcoming)
├── antigravity.md                # Engineering governance, locked tokens, and non-negotiable domain rules
├── architecture_conventions.md   # Directory contracts, module boundaries, and API conventions
├── farm_rich_prd.md              # Product Requirements Document (Abuja Launch MVP 1)
└── .gitignore
```

---

## Core Business & Domain Rules (MVP 1)

1. **Integer Kobo Currency Math:** All prices, fees, discounts, and totals are stored and calculated strictly as integer Kobo (`₦1 = 100 Kobo`, e.g., `₦18,500 = 1850000`). Floating-point Naira math is prohibited.
2. **Thursday 6:00 PM WAT Cut-Off:** All weekly cut-off checks and schedule rollovers run strictly in `Africa/Lagos` (`UTC+1`). Free slot changes, address updates, and week pauses are permitted only before cut-off.
3. **4-Week Price-Locked Subscriptions:** Upfront 4-week plans lock box pricing with an **8% discount** and generate 4 independent weekly fulfilment instances (`SCHEDULED -> PACKED -> OUT_FOR_DELIVERY -> DELIVERED`, or `PAUSED` before cut-off).
4. **Explicit Substitution Consent:** Zero silent swaps. Every order captures either `CALL_APPROVE` (call before substituting) or `AUTO_REFUND` (refund unavailable item automatically).
5. **Abuja Launch Zones:**
   - **Central Abuja Tier (`₦1,500` / drop):** Maitama, Wuse II, Asokoro
   - **Mainland Metro Tier (`₦2,000` / drop):** Gwarinpa, Jabi / Utako
   - **Airport Corridor Tier (`₦2,500` / drop):** Lugbe / Airport Rd
6. **Payments & Alerts:** Paystack and Flutterwave checkout with server-side webhook verification. MVP 1 notifications are **email-only** (no WhatsApp bots, wallets, loyalty points, or live rider GPS maps).

---

## Current Project Status

| Area | Status | Notes |
| --- | --- | --- |
| **Customer Storefront (`/`, `/catalogue`, `/checkout`)** | Ready | Built with Next.js 15 App Router, Zod validation, and integer Kobo cart math |
| **Standalone Receipt (`/order-confirmation/[orderRef]`)** | Ready | Printable paper-style receipt with copyable reference and locked price summary |
| **Standalone Auth (`/login`)** | Ready | Sign in, create account, password reset, and `?redirect=` return flow |
| **Subscriber Dashboard (`/dashboard/*`)** | Ready | Collapsible sidebar, Overview, Weekly Deliveries, Order History, Saved Addresses, Profile & Preferences |
| **Admin & Operations Console (`/admin/*`)** | Ready | RBAC console (`Super Admin`, `Ops Manager`, `Packer`, `Dispatcher`) with Overview, Orders, Picking & Packing slips, Dispatch & Rider fleet, Payments reconciliation, Catalogue CRUD, Abuja Logistics caps, and Reports |
| **Backend API (`backend/`)** | Planned | Express + TypeScript + Prisma + PostgreSQL modular monolith |

---

## Quick Start

### Prerequisites
- **Node.js** `20+`
- **npm** `10+`

### Run the Frontend Locally

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. See [frontend/README.md](./frontend/README.md) for routes, state architecture, scripts, and design tokens.

---

## Governance & Specifications

- [antigravity.md](./antigravity.md): Locked stack, color/font tokens, security boundaries, and human-approval gates.
- [architecture_conventions.md](./architecture_conventions.md): Frontend/backend layout and Express 4-file module conventions.
- [farm_rich_prd.md](./farm_rich_prd.md): Full Abuja MVP 1 scope and non-goals.
