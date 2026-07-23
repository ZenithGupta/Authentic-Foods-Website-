# Authentic Foods

## What This Is

A single-seller food preordering website for a home/cloud kitchen operation called "Authentic Foods." Customers browse a daily-changing menu, place preorders with guest checkout (name + phone, no account required), and pay online via Cashfree. The admin manages the menu, tracks orders, marks fulfillment, exports daily order summaries as PDF, and shares them to WhatsApp — all from a single dashboard.

## Core Value

Customers can preorder food online and pay upfront, and the admin can see every confirmed order in one place — no manual payment tracking, no missed orders.

## Business Context

- **Customer**: Local food buyers ordering from a home/cloud kitchen
- **Revenue model**: Direct food sales via preorders, online payment
- **Success metric**: Orders processed per day without manual payment confusion
- **Strategy notes**: Start with prototype (SQLite), go live with Postgres + custom domain when validated

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Guest checkout ordering (name + phone, no accounts)
- [ ] Daily-changing menu with admin CRUD (add/edit/delete items, toggle availability)
- [ ] Cashfree payment integration (automated, webhook-confirmed)
- [ ] Admin dashboard with order list, fulfillment tracking, payment proof
- [ ] Manual order creation/editing by admin (phone orders, gateway hiccups)
- [ ] PDF export of daily orders with summary
- [ ] WhatsApp sharing of PDF via native share sheet
- [ ] Accept/stop orders toggle
- [ ] Admin authentication (single account, password-protected)

### Out of Scope

- Multi-vendor / marketplace support — single seller only for MVP
- Customer accounts / login / order history — guest checkout by design
- Automatic WhatsApp Business API delivery — requires Meta verification, not MVP-realistic
- SMS/WhatsApp order confirmation to customers — future scope
- Delivery tracking / delivery slots — orders treated identically regardless of fulfillment method
- Refunds/cancellations flow — manual for now
- Analytics/reporting beyond daily PDF — future scope
- Menu categories/tags — flat list in MVP

## Context

- **Business type**: Home kitchen / cloud kitchen, mostly delivery, occasional pickup
- **Menu pattern**: Changes daily or per batch (today's special). Admin will actively edit menu every day — menu management UX must be fast.
- **Order volume**: Expect 30-100 orders/day initially, small team operation
- **Order batches**: Effectively two batches per day (lunch/evening), but system treats all as "today's orders" — no batch distinction in MVP
- **Payment**: Most transactions will be UPI-based small-ticket. Cashfree chosen for 0% UPI/RuPay fees (mid-2026 terms). Integration stubbed for prototype, real integration when going live.
- **Fulfillment**: Simple checkbox — admin marks orders as fulfilled when handed over. No delivery tracking.
- **Existing work**: PRD defined in `prd.md` with comprehensive feature specs, data model, and architecture decisions

## Constraints

- **Tech stack**: Next.js (React) full-stack, SQLite + Prisma for prototype, PostgreSQL when going live
- **Payment gateway**: Cashfree — isolated in its own module with clean interface (swappable)
- **Auth**: Single admin account, simple session-based auth (NextAuth or equivalent)
- **Mobile-first**: Most customers order from phones — responsive design is critical
- **Database**: Must persist across server restarts (no in-memory stores)
- **Prototype first**: Working demo before live deployment — Cashfree stubbed initially

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| SQLite for prototype, Postgres for production | Faster dev setup, Prisma makes migration a config change | — Pending |
| Guest checkout only, no customer accounts | Reduces friction for food ordering, MVP simplicity | — Pending |
| Cashfree as payment gateway | 0% UPI/RuPay fees, transparent docs, good for small-ticket food orders | — Pending |
| Payment module isolated behind interface | Enables testing without live payments, easy gateway swap later | — Pending |
| Flat menu (no categories) | Simplifies MVP, daily menus are typically small enough | — Pending |
| Native share sheet for WhatsApp (not Business API) | Avoids Meta verification complexity, one-tap sharing is good enough for MVP | — Pending |
| Single admin account | Single-seller operation, no need for role-based access in MVP | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-23 after initialization*
