# Product Requirements Document: Food Preorder Website (MVP)

## 1. Overview

A single-seller food preordering website. Customers browse a menu, place a preorder (guest checkout — no login required), and pay online through an integrated payment gateway. The admin (seller) manages the menu, views/manages incoming orders, tracks fulfillment, exports the day's orders as a PDF, and can share that PDF to WhatsApp. The admin can pause/close bookings at any time.

This is a single-vendor system — one seller, one menu, one admin account. No multi-vendor/marketplace support in MVP.

## 2. Goals

- Let customers preorder food online without creating an account.
- Let the admin fully manage the menu (add/edit/remove items, any number of items).
- Collect payment upfront via an online payment gateway (no manual/offline payment handling).
- Give the admin a single dashboard to see all of today's orders, who ordered what, and mark orders as fulfilled.
- Let the admin export and share the day's orders quickly (PDF + WhatsApp) without manual data entry.
- Let the admin stop taking new orders instantly when at capacity.

## 3. User Roles

| Role | Access |
|---|---|
| **Customer** | Public site. No login. Browses menu, places order, pays, gets confirmation. |
| **Admin** | Password-protected dashboard. Manages menu, views orders, exports/shares data, toggles booking status. Single admin account is sufficient for MVP. |

## 4. Core User Flows

### 4.1 Customer flow
1. Customer visits the site and sees the current menu (items, descriptions, prices).
2. Customer adds item(s) to their order and specifies quantity per item.
3. If bookings are **closed** by admin, the site shows a "not accepting orders right now" state and blocks checkout.
4. Customer enters **name** and **contact number** (guest checkout, no account).
5. Customer proceeds to payment via the integrated gateway.
6. On successful payment, an order confirmation is shown (and ideally sent via SMS/WhatsApp link — see Future Scope).
7. On failed/abandoned payment, no order is created (or order is marked "unpaid" and excluded from admin's confirmed list — see 5.3).

### 4.2 Admin flow
1. Admin logs in to the dashboard.
2. Admin manages the menu (add/edit/delete items).
3. Admin views a live list of today's orders as they come in.
4. Admin ticks off orders as "fulfilled" once handed over/delivered.
5. Admin can toggle "Stop taking orders" at any time — this immediately blocks new checkouts on the customer-facing site.
6. At day's end (or any time), admin generates a PDF summary of the day's orders and shares it to WhatsApp in one tap.

## 5. Feature Requirements

### 5.1 Menu Management (Admin)
- Add, edit, delete menu items. No limit on number of items.
- Each item has: **name**, **description**, **price**, **image**, **available/unavailable toggle**.
- No categories/tags in MVP — flat list of items.
- Changes reflect on the live customer site immediately.

### 5.2 Menu Display & Ordering (Customer)
- Public menu page listing all *available* items with description and price.
- Customer selects items and quantities, sees a running total.
- Simple cart/order summary before checkout.
- Checkout form: name, contact number (no account creation).

### 5.3 Payment Gateway Integration
- Fully automated online payment — no manual proof-of-payment upload. The gateway confirms payment status directly (webhook/callback), and only **paid** orders are treated as confirmed bookings.
- **Recommendation: Cashfree Payments.** As of mid-2026, Cashfree charges **0% fees on UPI/RuPay transactions** with instant settlement, and is running a **zero-platform-fee offer on the first ₹20 lakh of GMV for new merchants** (through FY27, subject to their T&Cs). This makes it the strongest fit for "maximum free transactions, minimal/no platform fees" — most preorder payments will be UPI-based small-ticket transactions.
- **Alternative:** PhonePe Payment Gateway — Standard Plan is listed as free (no setup fee, no AMC), but has less mature/transparent documentation than Cashfree. Worth a fallback evaluation.
- **Action item before build:** confirm current Cashfree fee terms and complete merchant KYC/onboarding (this takes a few days) — do this early since it can block payment testing.
- Order should only appear in the admin's "confirmed orders" list once payment is verified successful.

### 5.3a Proof of Payment (from Cashfree)
Yes — Cashfree provides transaction-level proof automatically, no separate gateway needed. When you fetch payment details for an order (via API or webhook), Cashfree returns:
- **`cf_payment_id`** — Cashfree's own payment ID
- **`bank_reference` / UTR** — the bank/UPI transaction reference number (the same reference a bank statement shows — this is the strongest "proof")
- **`payment_method`** — e.g. UPI, card, netbanking, and sub-details (UPI ID, card last 4 digits, etc.)
- **`payment_status`** and **`payment_time`**

This is what should populate the order's proof-of-payment field — no manual screenshot needed since the gateway confirms it directly and it's independently verifiable against your bank statement/settlement report. Store the `cf_payment_id` and `bank_reference` (UTR) on the order as the proof-of-payment record.

### 5.4 Admin Order Dashboard
For every order, admin can see:
- Customer name
- Customer contact number
- Items booked + quantity per item
- Total amount paid
- Payment status + proof of payment (transaction reference returned by the gateway — see 5.3a)
- Order timestamp
- Fulfilled / Not fulfilled status (checkbox/toggle)
- Whether the order was placed by the customer online or created/edited manually by admin (see 5.4a)

### 5.4a Manual Order Management (Admin CRUD)
- Admin can **create** a new order manually from the dashboard (name, contact, items, quantities, amount, payment status) — for cases like a customer paying via a different method, a gateway hiccup, or a phone/in-person order.
- Admin can **edit** any existing order (items, quantities, contact info, payment status, proof-of-payment reference).
- Admin can **delete/cancel** an order.
- Every order stores whether it was customer-placed or admin-created/edited, so the daily records stay trustworthy even after manual fixes.

### 5.5 Today's Orders Group + Fulfillment Tracking
- A dedicated view showing only **today's** orders (auto-filtered by date).
- Admin can tick off each order as "fulfilled" as it's handed over.
- Fulfilled orders are visually distinguished (e.g., greyed out / moved to bottom) but stay visible for reference — not deleted.

### 5.6 Daily PDF Export
- Admin can generate a PDF summary of the day's orders (or a selected date) with: customer name, items + quantities, amount, fulfillment status, and a total order count / total revenue summary at the top.
- Downloadable directly from the admin dashboard.

### 5.7 WhatsApp Sharing
- One-tap sharing of the generated PDF to WhatsApp from the admin UI.
- **Technical note:** Directly and automatically posting into a specific WhatsApp group without any tap from the admin requires the official WhatsApp Business Platform (Cloud API), which needs Meta business verification and is a heavier/paid integration — not realistic for MVP.
- **MVP approach:** use the device's native share sheet (Web Share API) so the admin taps "Share to WhatsApp" and picks their group — one tap, no manual file attaching. This achieves "WhatsApp forwarded directly through UI" in practice without needing WhatsApp Business API approval.
- **Future scope:** automatic, no-tap delivery to a fixed WhatsApp group via WhatsApp Business Cloud API, once volume justifies the setup effort/cost.

### 5.8 Stop/Resume Bookings
- Single toggle in the admin dashboard: "Accepting Orders" ON/OFF.
- When OFF, the customer-facing site blocks new checkouts and shows a clear message (e.g., "Not accepting orders right now — check back later").
- Existing already-placed orders are unaffected.

## 6. Data Model (high-level)

**MenuItem**
- id, name, description, price, image_url, is_available

**Order**
- id, customer_name, customer_contact, total_amount, payment_status (pending/paid/failed), **cf_payment_id** (proof of payment), **bank_reference/UTR** (proof of payment), is_fulfilled, order_source (customer/admin), order_date, created_at

**OrderItem**
- id, order_id, menu_item_id, item_name (snapshot), item_price (snapshot), quantity

*Note: proof of payment lives on the **Order**, not OrderItem — a single payment covers the whole order (all items in the cart), not each line item individually.*

**AdminSettings**
- accepting_orders (boolean)

*(Snapshotting item name/price on OrderItem protects historical orders from changing if the menu is edited later.)*

## 6a. Payment Gateway Architecture (Important)

The payment gateway integration must be **isolated in its own module** with a clean, well-documented interface — not scattered across the order/checkout code. Concretely:
- All Cashfree-specific code (API calls, webhook handling, SDK usage) lives in one dedicated module/folder (e.g. `payments/cashfree/`).
- The rest of the app (order creation, order status updates) talks to a generic interface — e.g. `createPaymentSession(order)`, `verifyPayment(orderId)` — not directly to Cashfree's SDK/API.
- This means: (a) payments can be disabled/stubbed out entirely for testing without touching order logic, and (b) swapping Cashfree for another gateway later only means writing a new module behind the same interface, not rewriting the app.

## 7. Non-Functional Requirements
- Mobile-responsive — most customers will order from their phone.
- Admin dashboard behind authentication (simple username/password is sufficient for a single admin in MVP).
- Basic input validation (valid contact number, non-empty name, quantity ≥ 1).
- Order data persisted in a proper database (not in-memory) — orders must survive server restarts.

## 8. MVP Scope Summary

**In scope:**
- Menu CRUD (admin)
- Guest checkout ordering (customer)
- Cashfree (or similar) payment integration, automated confirmation
- Admin dashboard: all order details, today's orders view, fulfillment checkboxes
- PDF export of daily orders
- One-tap WhatsApp share of PDF via native share sheet
- Accept/stop orders toggle

**Out of scope for MVP (not being built right now):**
- Multi-vendor support
- Customer accounts / order history / login
- Automatic (no-tap) WhatsApp Business API delivery to a group
- SMS/WhatsApp order confirmation to customers
- Delivery tracking / delivery slots (this is preorder pickup-style unless specified otherwise)
- Refunds/cancellations flow
- Analytics/reporting beyond the daily PDF

## 9. Decisions (previously open questions)
- **Pickup vs. delivery:** both exist, but the system treats every order identically — no segregation, tagging, or separate handling by fulfillment type. This is also why fulfillment tracking is a simple tick-off, left entirely to admin's judgement.
- **Batches (lunch/evening):** there are effectively two order batches a day, but the system does not need to distinguish or manage this in MVP — "today's orders" as one group is sufficient for now.
- **Order cutoff:** no automatic cutoff time. Admin fully controls this manually via the accept/stop-orders toggle.
- **Minimum order value:** none.

## 10. Suggested Tech Stack (for Antigravity build)
- **Frontend:** Next.js (React) — handles both customer site and admin dashboard in one project, good mobile responsiveness out of the box.
- **Backend:** Next.js API routes or a lightweight Node/Express backend.
- **Database:** PostgreSQL (or SQLite for very early MVP/testing) via an ORM like Prisma.
- **Payment:** Cashfree Payment Gateway SDK/API.
- **PDF generation:** a library like `pdf-lib` or `jsPDF` on the backend/frontend.
- **Auth (admin only):** simple session-based auth or a library like NextAuth with a single hardcoded/admin-seeded account.