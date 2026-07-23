# Roadmap: Authentic Foods

**Created:** 2026-07-23
**Phases:** 6
**Mode:** Vertical MVP — each phase delivers an end-to-end user capability

## Milestone 1: MVP

### Phase 1: Project Foundation & Menu Display
**Goal:** Set up the Next.js project with database schema and deliver a browsable public menu page — the customer's first experience.
**Mode:** mvp
**Requirements:** MENU-01, MGMT-01, MGMT-02, MGMT-03, MGMT-04, MGMT-05
**Success Criteria:**
1. Next.js app runs locally with SQLite + Prisma configured
2. Database schema created for MenuItem, Order, OrderItem, AdminSettings
3. Admin can add/edit/delete menu items and toggle availability via a basic admin page
4. Customer can browse all available items on a public menu page with name, description, price, and image
5. Menu changes by admin reflect immediately on the customer-facing page

### Phase 2: Cart & Guest Checkout
**Goal:** Customer can build an order from the menu, review it, and submit with guest checkout — the core ordering flow without payment.
**Mode:** mvp
**Requirements:** MENU-02, MENU-03, MENU-04
**Success Criteria:**
1. Customer can add items to a cart and specify quantity per item
2. Cart shows running total and full order summary
3. Customer can enter name and contact number at checkout
4. Order is created in the database (initially without payment — payment comes in Phase 3)
5. Mobile-responsive checkout flow works smoothly on phone-sized screens

### Phase 3: Cashfree Payment Integration
**Goal:** Integrate Cashfree payment gateway (sandbox/test mode) so orders are only confirmed after successful payment — the trust backbone.
**Mode:** mvp
**Requirements:** PAY-01, PAY-02, PAY-03, PAY-04
**Success Criteria:**
1. Payment module isolated in its own folder (e.g., `payments/cashfree/`) with a clean interface
2. Customer is redirected to Cashfree test payment page after checkout
3. Webhook/callback confirms payment and marks order as paid
4. cf_payment_id and bank_reference (UTR) stored on the order as proof of payment
5. Checkout is blocked when admin has turned off bookings

### Phase 4: Admin Dashboard & Order Management
**Goal:** Admin has a complete dashboard to view, track, and manage all orders — the operational command center.
**Mode:** mvp
**Requirements:** ORD-01, ORD-02, ORD-03, ORD-04, MORD-01, MORD-02, MORD-03, MORD-04, AUTH-01, AUTH-02, AUTH-03, AUTH-04
**Success Criteria:**
1. Admin can log in with username/password and session persists
2. Dashboard shows all orders with full details (name, contact, items, quantities, total, payment status, proof, timestamp, fulfillment, source)
3. Admin can mark orders as fulfilled — fulfilled orders visually distinguished
4. Today's orders view is auto-filtered by date
5. Admin can create, edit, and delete orders manually — order source (customer/admin) is tracked

### Phase 5: PDF Export & WhatsApp Sharing
**Goal:** Admin can generate a daily order summary PDF and share it to WhatsApp in one tap — the end-of-day workflow.
**Mode:** mvp
**Requirements:** EXP-01, EXP-02, EXP-03
**Success Criteria:**
1. Admin can generate a PDF summary for today's orders (or a selected date) with all required fields
2. PDF includes total order count and total revenue summary at the top
3. PDF is downloadable directly from the dashboard
4. One-tap "Share to WhatsApp" button uses Web Share API / native share sheet

### Phase 6: Booking Control & Polish
**Goal:** Admin can control order intake with a single toggle, and the full app is polished for prototype demo — the finishing touches.
**Mode:** mvp
**Requirements:** BOOK-01, BOOK-02, BOOK-03
**Success Criteria:**
1. "Accepting Orders" toggle works in admin dashboard (ON/OFF)
2. When OFF, customer site shows clear "Not accepting orders right now" message and blocks checkout
3. Existing already-placed orders are unaffected
4. End-to-end flow works: menu → cart → checkout → payment → admin sees order → fulfill → export PDF → share
5. Mobile-responsive design polished across all pages

---
*Roadmap created: 2026-07-23*
*Last updated: 2026-07-23 after initial creation*
