---
slug: upload-menu-item-images-to-cloudflare-r2
date: 2026-08-10
status: complete
---

# Upload menu item images to Cloudflare R2

## What was done

- Added `@aws-sdk/client-s3` dependency
- New `app/src/lib/storage/r2.ts` — R2 client (S3-compatible API), `uploadImage()`,
  `getImageUrl()`, `getObject()`, `sanitizeKey()`. Reads env with both
  `.env.local` and `infra/scripts/ssm.env` naming (`CLOUDFLARE_ACCOUNT_ID`/`R2_ACCOUNT_ID`,
  `R2_ACCESS_KEY_SECRET`/`R2_SECRET_ACCESS_KEY`, `R2_BUCKET`/`R2_BUCKET_NAME`).
- Rewrote `app/src/app/astera-food-delivery-1536/api/upload/route.ts` — admin-auth
  protected, validates `image/*` + 5 MB cap, uploads to bucket
  `authentic-parathas-assets`, returns `imageUrl` (admin UI unchanged).
- New `app/src/app/astera-food-delivery-1536/api/images/[...key]/route.ts` — GET
  proxy streaming from R2 for private buckets; path-traversal safe.
- `app/.env.local` — added `R2_BUCKET="authentic-parathas-assets"`.

## Verification

- `npx tsc --noEmit` clean, `npm run build` clean
- Live R2 roundtrip (PUT 200 / GET 200 / DELETE 204) with real credentials
- Dev server: proxy route served the test image with `image/png` + 200;
  traversal attempt (`/api/images/../.env.local`) → 404
- Commit `6217518` on `main`

## Deploy notes (for the user)

- Push to GitHub → Vercel auto-deploys
- Set in Vercel env (Production): `R2_BUCKET=authentic-parathas-assets`
  (the account ID + access keys are already expected there)
- Optional: once `https://cdn.authenticparathas.in` is connected to the bucket as
  a custom domain, set `R2_PUBLIC_URL` and images will be served straight from
  the CDN instead of through the proxy route
