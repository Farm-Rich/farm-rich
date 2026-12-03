# PRODUCT REQUIREMENTS DOCUMENT (PRD)
**Product Name:** Farm Rich Food Mart — Scheduled Fresh Produce & Subscription Platform  
**Release Scope:** MVP 1 (Abuja Launch Edition)  
**Version:** 1.0  
**Status:** Approved for Engineering Execution

---

## 1. EXECUTIVE SUMMARY & PRODUCT VISION

**Farm Rich Food Mart** is a demand-led fresh produce and kitchen essentials platform serving households in **Abuja, Nigeria**. Unlike instant on-demand grocery delivery apps that hold perishable produce in cold rooms for days (leading to wilting, waste, and inflated delivery fees), Farm Rich operates on a **scheduled weekly harvest model**:

> *"You plan it. We source it fresh. Every week."*

Customers browse ready-made **Curated Boxes** (e.g., Nigerian Leafy Greens & Soup Bundle `FM1`, Fresh Salad, Stew & Stir-Fry Box `FM2`, Ready-to-Cook Prep Veggies & Fruit Combo `FM3`) plus optional **Checkout Add-Ons**, choose either a **1-Week One-Time Delivery** or a **4-Week Monthly Subscription (Save 8%)**, select a capped-capacity Abuja delivery window, and pay upfront before the **Thursday 6:00 PM WAT weekly cut-off**.

Farm Rich then procures exact confirmed quantities fresh, inspects and washes/preps produce, and dispatches across Abuja zones during scheduled Saturday and Wednesday windows.

---

## 2. TARGET USER PERSONAS

1. **Busy Abuja Household Shopper (Primary Buyer):**
   * Professionals and families in Maitama, Wuse II, Asokoro, Gwarinpa, Jabi, and Lugbe who want fresh, hygienically washed/chopped Nigerian greens, stew peppers, and fruits delivered reliably on Saturday mornings without visiting crowded markets.
2. **Diaspora / Family Gifter:**
   * Sons, daughters, or relatives ordering recurring 4-week fresh fruit and prep-veggie boxes delivered directly to ageing parents or loved ones in Abuja while receiving payment receipts under their own email.
3. **Farm Rich Operations & Procurement Team (Internal Staff):**
   * **Super Admin / Ops Manager:** Configures curated boxes, pricing, Abuja delivery zones, slot capacities, and monitors daily revenue.
   * **Procurement & Packing Staff:** Generates consolidated market shopping lists right after Thursday 6:00 PM WAT and prints itemized customer packing slips (including gift notes and substitution rules).
   * **Dispatch Coordinator:** Assigns riders to zone batches and updates delivery statuses (`Out for Delivery`, `Delivered`, `Failed Delivery`).

---

## 3. CORE BUSINESS RULES & SYSTEM INVARIANTS

1. **Scheduled Delivery Only:** Same-day or instant delivery does not exist in MVP 1. Every order must bind to an Abuja Delivery Zone and an open Delivery Slot.
2. **Thursday 6:00 PM WAT Cut-Off:**
   * Evaluated strictly on the backend server in `Africa/Lagos` (`WAT`) timezone.
   * Once `Thursday 18:00:00 WAT` passes, the current week's harvest cycle locks. New orders automatically assign to the next available cycle.
   * Customers can modify their delivery slot, address, or pause an upcoming week **only before** that week's cut-off timestamp.
3. **Slot Capacity Enforcement:** Each Abuja delivery window has a hard integer capacity (`maxCapacity`). Checkout reserves capacity atomically inside a PostgreSQL transaction so concurrent buyers cannot overbook a slot.
4. **4-Week Monthly Subscription Engine:**
   * Upfront payment for a 4-Week Plan creates **1 `Subscription` record** and **4 separate `FulfilmentInstance` records** (Week 1, Week 2, Week 3, Week 4).
   * **Price Lock Guarantee:** Box and add-on unit prices are snapshotted at payment confirmation (`lockedUnitPriceKobo`). Subsequent admin catalog price changes never alter active paid subscriptions.
   * **Add-On Frequency Rule:** Add-ons attached to a 4-Week Plan specify `ONCE` (delivered in Week 1 only) or `ALL_FOUR_WEEKS` (delivered across all 4 weeks).
5. **Approved Substitutions Only:** Farm Rich never performs silent item swaps. Every order captures the customer's explicit rule: `CALL_APPROVE` or `AUTO_REFUND`.
6. **Server-Verified Payments Only:** Orders transition from `PENDING_PAYMENT` to `PAID` strictly upon cryptographic verification of a **Paystack** or **Flutterwave** server webhook.

---

## 4. FUNCTIONAL REQUIREMENTS BY MODULE

### 4.1 Public Storefront (`(storefront)`)
* **FR-1.1 Landing / Home Page (`/`):**
  * Live ticking countdown banner to **Thursday 6:00 PM WAT**.
  * Live **Abuja Delivery Windows** strip showing open vs. full slots and remaining capacity.
  * 3-step *How It Works* flow, Featured Curated Boxes with **4-Week (-8%) / 1-Week** toggle, *100% Farm-Fresh Guarantee & Approved Substitutions* banner, Abuja testimonials, and interactive Abuja Neighborhood Coverage Checker.
* **FR-1.2 Curated Boxes & Produce Catalogue (`/catalogue`):**
  * Global **4-Week Subscription (Save 8%)** vs. **1-Week One-Time** plan toggle updating all box prices dynamically.
  * Filter by category (`All Items`, `Curated Boxes`, `Prep Veggies`, `Fresh Fruits`, `Stew & Soup Bases`, `Nuts, Seeds & Spices`), keyword search, and price sorting.
  * **Curated Box Cards (`FM1`–`FM4`):** Display box code, image, key itemized contents, locked weekly/monthly price comparison, **Customize** modal trigger, and **Add Box** quick-add.
  * **Box Customization Modal:** Shows full itemized contents, freshness/substitution policy note, optional checkout add-on checkboxes, and a **Week 1 Only (1x)** vs. **All 4 Weekly Deliveries (4x)** frequency toggle.
  * **Individual Produce Cards:** Show availability badge (`In Stock`, `Limited Harvest`, `Out of Stock` with disabled add button) and `1x` vs `4x` schedule toggle.
* **FR-1.3 Harvest Basket Drawer:**
  * Slide-out basket supporting quantity increments/decrements, itemized add-on breakdowns, subtotal calculation, and transition to `/checkout`.
* **FR-1.4 Scheduled Checkout & Order Confirmation (`/checkout`, `/order-confirmation/[orderRef]`):**
  * **Step 1 — Delivery Details & Abuja Zone:** Signed-in vs. Guest checkout mode; 1-click saved Abuja address quick-fill; optional **Send as a Gift** recipient name, `+234` phone, and packing slip gift note; Abuja zone tier selector (`Maitama`, `Wuse II`, `Asokoro`, `Gwarinpa`, `Jabi / Utako`, `Lugbe / Airport Rd`) dynamically calculating per-drop delivery fees; street address, nearest landmark, estate gate pass code, and produce handling note.
  * **Step 2 — Schedule & Preferences:** Delivery window picker with real-time slot capacity, visual 4-week dated fulfilment timeline, and 2-option seasonal substitution selector (`CALL_APPROVE` vs `AUTO_REFUND`).
  * **Step 3 — Payment & Confirmation:** Order summary with collapsible box contents accordion, expandable inline *Cut-Off & Refund Rules* drawer, Paystack/Flutterwave gateway selection, webhook verification state, and printable receipt displaying all 4 scheduled `FulfilmentInstance` cards.

### 4.2 Customer Account Portal (`(portal)`)
* **FR-2.1 Authentication (`/login`):** Email/password registration, sign-in, and password reset. Auto-links guest checkouts matching the buyer's email.
* **FR-2.2 Subscription & Delivery Dashboard (`/account`, `/account/deliveries`):**
  * View active 4-week subscription progress (e.g., *Delivery 2 of 4*).
  * View individual status badges per weekly `FulfilmentInstance` (`Scheduled`, `Packed`, `Out for Delivery`, `Delivered`, `Failed`).
  * Pre-cut-off self-service actions: change delivery time window or address for upcoming unlocked weeks.
* **FR-2.3 Order History & Saved Addresses (`/account/orders`, `/account/addresses`):**
  * View locked itemized receipts, gateway transaction references, and manage saved Abuja addresses + gate notes.

### 4.3 Admin & Operations Console (`/admin`)
* **FR-3.1 Operations Overview (`/admin`):** KPI cards for current cycle paid orders, total revenue (NGN), active 4-week subscriptions, slot utilization, and countdown to cut-off lock.
* **FR-3.2 Orders Management (`/admin/orders`):** Filter orders by delivery date, time slot, Abuja zone, and payment/fulfilment status; inspect full order detail drawer; update fulfilment statuses and log partial refunds for unfulfilled items.
* **FR-3.3 Catalogue & Box Manager (`/admin/catalogue`):** Create/edit curated boxes, manage box item lists, update individual produce pricing, and toggle stock availability (`IN_STOCK`, `LIMITED`, `OUT_OF_STOCK`).
* **FR-3.4 Logistics & Cut-Off Manager (`/admin/logistics`):** Configure Abuja delivery zones, per-drop delivery fees, delivery days, time windows, and slot capacity limits.
* **FR-3.5 Picking & Packing Lists (`/admin/picking-packing`):**
  * **Consolidated Market Shopping List:** Aggregates exact total quantities of every raw item across all confirmed paid orders for the active cycle (e.g., *Total Ugu Bunches: 84, Total Tatashe: 62kg*) for market procurement.
  * **Printable Customer Packing Slips:** Individual box slips displaying recipient info, estate gate pass, produce handling notes, gift message, and substitution rule (`CALL_APPROVE` / `AUTO_REFUND`).
* **FR-3.6 Dispatch & Reconciliation Reports (`/admin/dispatch`, `/admin/reports`):** Assign riders to zone delivery batches, mark deliveries completed/failed, and export daily revenue & product demand summaries.

---

## 5. CORE DATA MODELS (PRISMA / POSTGRESQL OVERVIEW)

All currency fields are stored as **integers in Kobo** (`*Kobo`).

* **`User`:** `id`, `fullName`, `email` (unique), `phone`, `passwordHash`, `role` (`CUSTOMER`, `SUPER_ADMIN`, `OPS_MANAGER`, `PACKER`, `DISPATCHER`), `createdAt`.
* **`Address`:** `id`, `userId`, `label`, `zoneId`, `streetAddress`, `landmark`, `gatePassNote`, `produceHandlingNote`, `isDefault`.
* **`DeliveryZone`:** `id`, `name`, `tierName`, `deliveryFeeKobo`, `isActive`.
* **`DeliverySlot`:** `id`, `zoneId`, `dayOfWeek`, `startTime`, `endTime`, `maxCapacity`, `isActive`.
* **`Product`:** `id`, `type` (`CURATED_BOX` | `INDIVIDUAL_ITEM`), `code` (e.g., `FM1`), `name`, `description`, `unitLabel`, `category`, `weeklyPriceKobo`, `monthlyPriceKobo`, `stockStatus` (`IN_STOCK` | `LIMITED` | `OUT_OF_STOCK`), `imageUrl`.
* **`BoxItem`:** `id`, `boxProductId`, `itemName`, `quantityLabel`, `sortOrder`.
* **`Order`:** `id`, `orderRef` (unique, e.g., `FR-2026-8492`), `userId`, `planType` (`ONE_TIME_WEEKLY` | `FOUR_WEEK_MONTHLY`), `status` (`PENDING_PAYMENT` | `PAID` | `CANCELLED` | `REFUNDED`), `zoneId`, `slotId`, `isGift`, `recipientName`, `recipientPhone`, `giftNote`, `deliveryAddressSnapshot`, `substitutionPreference` (`CALL_APPROVE` | `AUTO_REFUND`), `subtotalKobo`, `discountKobo`, `deliveryFeeKobo`, `totalPaidKobo`, `createdAt`.
* **`OrderItem`:** `id`, `orderId`, `productId`, `productNameSnapshot`, `lockedUnitPriceKobo`, `quantity`, `addonFrequency` (`ONCE` | `ALL_FOUR_WEEKS`), `isAddon`.
* **`FulfilmentInstance`:** `id`, `orderId`, `weekNumber` (`1`–`4`), `scheduledDate`, `slotId`, `cutoffTimestamp`, `status` (`SCHEDULED` | `LOCKED_FOR_PROCUREMENT` | `PACKED` | `OUT_FOR_DELIVERY` | `DELIVERED` | `FAILED`), `riderName`, `deliveredAt`.
* **`PaymentTransaction`:** `id`, `orderId`, `gateway` (`PAYSTACK` | `FLUTTERWAVE`), `gatewayRef` (unique), `amountKobo`, `status` (`INITIALIZED` | `VERIFIED` | `FAILED` | `REFUNDED`), `rawWebhookPayload`, `verifiedAt`.

---

## 6. MVP 1 EXPLICIT NON-GOALS (OUT OF SCOPE)

To guarantee a fast, stable, revenue-generating launch within 4–5 weeks, MVP 1 strictly excludes:
* WhatsApp Business API bots or automated WhatsApp messaging (email alerts only).
* Native iOS / Android mobile apps (responsive web application only).
* Real-time rider GPS map tracking.
* Customer wallet credits, referral codes, or loyalty points engines.
* Multi-warehouse inventory or supplier self-service portals.

---

## 7. DEFINITION OF DONE (ACCEPTANCE CRITERIA)

1. A customer can select a Curated Box (`FM1`–`FM4`), attach optional add-ons (`1x` or `4x`), select an open Abuja delivery slot, and complete checkout via Paystack or Flutterwave.
2. Attempting to book a full slot or past the `Thursday 6:00 PM WAT` cut-off is rejected cleanly by the backend API and rolls into the next eligible cycle.
3. Webhook verification idempotently marks the order `PAID`, decrements slot capacity atomically, and generates **4 distinct `FulfilmentInstance` records** for a 4-Week Monthly Plan.
4. Admin staff can view the consolidated market picking list and print customer packing slips showing gift notes, estate gate instructions, and substitution rules.