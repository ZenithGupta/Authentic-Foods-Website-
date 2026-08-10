---
slug: fix-cashfree-checkout-failing-with-payme
date: 2026-08-10
status: in-progress
---

# Fix Cashfree checkout failing with `payment_session_id_invalid`

## Problem

Live Cashfree payments fail on the deployed site with:

```
{"message":"payment_session_id is not present or is invalid","code":"payment_session_id_invalid","type":"request_failed"}
```

## Root cause

`app/src/app/astera-food-delivery-1536/order-status/page.tsx` hardcodes the Cashfree
drop-in SDK to sandbox mode:

```ts
const cashfree = await load({ mode: "sandbox" });
```

The server (`create-session` route) creates the payment session against **production**
(when `CASHFREE_ENV=PRODUCTION` with real keys). The SDK then tries to open that
session against the **sandbox** environment, where the session ID does not exist →
`payment_session_id_invalid`.

## Fix

Make the SDK mode follow the server environment (single source of truth = `CASHFREE_ENV`):

1. `app/src/lib/payments/cashfree.ts`
   - Add `mode: "sandbox" | "production"` to `PaymentSessionResult`
   - Return `mode` derived from `getCashfreeConfig().env` in `createCashfreePaymentOrder` (both simulator and real paths)

2. `app/src/app/astera-food-delivery-1536/api/payments/create-session/route.ts`
   - No change needed — response spreads `...paymentSession`, so `mode` flows through automatically

3. `app/src/app/astera-food-delivery-1536/order-status/page.tsx`
   - Use `load({ mode: data.mode || "sandbox" })` instead of the hardcoded `"sandbox"`
   - Fallback keeps old behavior if the server hasn't rolled out yet

## Verification

- `npx tsc --noEmit` passes
- `npm run build` passes
- Confirm `mode` in create-session response matches `CASHFREE_ENV`
