<!-- GSD:project-start source:PROJECT.md -->

## Project

**Authentic Foods**

A single-seller food preordering website for a home/cloud kitchen operation called "Authentic Foods." Customers browse a daily-changing menu, place preorders with guest checkout (name + phone, no account required), and pay online via Cashfree. The admin manages the menu, tracks orders, marks fulfillment, exports daily order summaries as PDF, and shares them to WhatsApp — all from a single dashboard.

**Core Value:** Customers can preorder food online and pay upfront, and the admin can see every confirmed order in one place — no manual payment tracking, no missed orders.

### Constraints

- **Tech stack**: Next.js (React) full-stack, SQLite + Prisma for prototype, PostgreSQL when going live
- **Payment gateway**: Cashfree — isolated in its own module with clean interface (swappable)
- **Auth**: Single admin account, simple session-based auth (NextAuth or equivalent)
- **Mobile-first**: Most customers order from phones — responsive design is critical
- **Database**: Must persist across server restarts (no in-memory stores)
- **Prototype first**: Working demo before live deployment — Cashfree stubbed initially

<!-- GSD:project-end -->

<!-- GSD:stack-start source:STACK.md -->

## Technology Stack

Technology stack not yet documented. Will populate after codebase mapping or first phase.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.agents/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:

- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
