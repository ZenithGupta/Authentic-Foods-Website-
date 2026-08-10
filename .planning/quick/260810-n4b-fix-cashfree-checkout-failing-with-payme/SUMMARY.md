---
slug: fix-cashfree-checkout-failing-with-payme
date: 2026-08-10
status: complete
---

# Fix Cashfree checkout failing with `payment_session_id_invalid`

## What was done

- `app/src/lib/payments/cashfree.ts`
  - Added `mode: "sandbox" | "production"` to `PaymentSessionResult`
  - Added `getCashfreeSdkMode()` helper deriving SDK mode from `CASHFREE_ENV`
  - `createCashfreePaymentOrder` now returns `mode` in all return paths (simulator, existing-order, fresh order)
- `app/src/app/astera-food-delivery-1536/order-status/page.tsx`
  - Drop-in SDK now uses `load({ mode: data.mode || "sandbox" })` instead of hardcoded `"sandbox"`
- `create-session` route needed no change — it spreads `...paymentSession` so `mode` flows through

## Verification

- `npx tsc --noEmit` — clean
- `npm run build` — clean
- Commit `809d51b` on `main`

## Notes for the user

- After deploying this fix, ensure **all three** env vars in Vercel are set for Production: `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY` (production keys), `CASHFREE_ENV=PRODUCTION`
- Server and SDK now always agree on the environment — no more mismatch
