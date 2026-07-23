# Requirements: Authentic Foods

**Defined:** 2026-07-23
**Core Value:** Customers can preorder food online and pay upfront, and the admin can see every confirmed order in one place — no manual payment tracking, no missed orders.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Menu Display & Ordering

- [ ] **MENU-01**: Customer can browse all available menu items with name, description, price, and image
- [ ] **MENU-02**: Customer can add items to order and specify quantity per item
- [ ] **MENU-03**: Customer can see running total and order summary before checkout
- [ ] **MENU-04**: Customer can checkout with name and contact number (guest, no account)

### Menu Management

- [ ] **MGMT-01**: Admin can add new menu items with name, description, price, and image
- [ ] **MGMT-02**: Admin can edit existing menu items
- [ ] **MGMT-03**: Admin can delete menu items
- [ ] **MGMT-04**: Admin can toggle individual items as available/unavailable
- [ ] **MGMT-05**: Menu changes reflect on customer site immediately

### Payment

- [ ] **PAY-01**: Customer can pay online via Cashfree gateway (UPI, cards, netbanking) — using test/sandbox mode initially
- [ ] **PAY-02**: Payment confirmation via webhook/callback — only paid orders become confirmed bookings
- [ ] **PAY-03**: Store cf_payment_id and bank_reference (UTR) as proof of payment on each order
- [ ] **PAY-04**: Checkout is blocked when admin has closed bookings

### Order Dashboard

- [ ] **ORD-01**: Admin can see all orders with: customer name, contact, items + quantities, total amount, payment status, proof of payment (transaction ref), timestamp, fulfillment status, order source
- [ ] **ORD-02**: Admin can mark orders as fulfilled via checkbox/toggle
- [ ] **ORD-03**: Fulfilled orders are visually distinguished (greyed out / moved to bottom) but remain visible
- [ ] **ORD-04**: Dedicated "today's orders" view auto-filtered by date

### Manual Order Management

- [ ] **MORD-01**: Admin can create a new order manually from dashboard (name, contact, items, quantities, amount, payment status)
- [ ] **MORD-02**: Admin can edit any existing order (items, quantities, contact info, payment status, proof-of-payment reference)
- [ ] **MORD-03**: Admin can delete/cancel an order
- [ ] **MORD-04**: Every order stores whether it was customer-placed or admin-created/edited

### Export & Sharing

- [ ] **EXP-01**: Admin can generate a PDF summary of the day's orders (or selected date) with customer name, items + quantities, amount, fulfillment status, and total order count / total revenue summary
- [ ] **EXP-02**: PDF is downloadable directly from admin dashboard
- [ ] **EXP-03**: One-tap share of PDF to WhatsApp via native share sheet (Web Share API)

### Booking Control

- [ ] **BOOK-01**: Single toggle in admin dashboard: "Accepting Orders" ON/OFF
- [ ] **BOOK-02**: When OFF, customer site blocks new checkouts and shows "Not accepting orders right now" message
- [ ] **BOOK-03**: Existing already-placed orders are unaffected when bookings are closed

### Admin Authentication

- [ ] **AUTH-01**: Admin can log in with username and password
- [ ] **AUTH-02**: Admin dashboard is password-protected (unauthenticated users cannot access)
- [ ] **AUTH-03**: Single admin account (no multi-user support needed)
- [ ] **AUTH-04**: Admin session persists across browser refresh (stay logged in)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Customer Notifications

- **NOTF-01**: Customer receives SMS/WhatsApp confirmation after successful order
- **NOTF-02**: Customer receives order status updates

### Advanced Reporting

- **RPT-01**: Admin can view analytics beyond daily PDF (weekly/monthly summaries)
- **RPT-02**: Admin can view revenue trends and popular items

### Delivery Management

- **DEL-01**: Delivery slot selection by customer
- **DEL-02**: Delivery tracking for customers

### Refunds

- **REF-01**: Automated refund/cancellation flow via payment gateway

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Multi-vendor / marketplace | Single seller operation — not needed |
| Customer accounts / login / order history | Guest checkout by design — reduces friction |
| WhatsApp Business API (automatic no-tap delivery) | Requires Meta business verification — too heavy for MVP |
| Menu categories / tags | Flat list sufficient — daily menus are small |
| Delivery tracking / delivery slots | Orders treated identically — admin handles fulfillment manually |
| Mobile native app | Web-first, responsive design covers mobile ordering |
| OAuth / social login for admin | Username/password sufficient for single admin |
| Order cutoff times | Admin controls manually via accept/stop toggle |
| Minimum order value | Not needed for MVP |
| Batch distinction (lunch/evening) | "Today's orders" as one group is sufficient |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| MENU-01 | Phase 1 | Pending |
| MENU-02 | Phase 2 | Pending |
| MENU-03 | Phase 2 | Pending |
| MENU-04 | Phase 2 | Pending |
| MGMT-01 | Phase 1 | Pending |
| MGMT-02 | Phase 1 | Pending |
| MGMT-03 | Phase 1 | Pending |
| MGMT-04 | Phase 1 | Pending |
| MGMT-05 | Phase 1 | Pending |
| PAY-01 | Phase 3 | Pending |
| PAY-02 | Phase 3 | Pending |
| PAY-03 | Phase 3 | Pending |
| PAY-04 | Phase 3 | Pending |
| ORD-01 | Phase 4 | Pending |
| ORD-02 | Phase 4 | Pending |
| ORD-03 | Phase 4 | Pending |
| ORD-04 | Phase 4 | Pending |
| MORD-01 | Phase 4 | Pending |
| MORD-02 | Phase 4 | Pending |
| MORD-03 | Phase 4 | Pending |
| MORD-04 | Phase 4 | Pending |
| EXP-01 | Phase 5 | Pending |
| EXP-02 | Phase 5 | Pending |
| EXP-03 | Phase 5 | Pending |
| BOOK-01 | Phase 6 | Pending |
| BOOK-02 | Phase 6 | Pending |
| BOOK-03 | Phase 6 | Pending |
| AUTH-01 | Phase 4 | Pending |
| AUTH-02 | Phase 4 | Pending |
| AUTH-03 | Phase 4 | Pending |
| AUTH-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 31 total
- Mapped to phases: 31
- Unmapped: 0 ✓

---
*Requirements defined: 2026-07-23*
*Last updated: 2026-07-23 after initial definition*
