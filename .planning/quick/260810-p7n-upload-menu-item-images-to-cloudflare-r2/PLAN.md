---
slug: upload-menu-item-images-to-cloudflare-r2
date: 2026-08-10
status: in-progress
---

# Upload menu item images to Cloudflare R2

## Problem

The admin image upload feature exists (`POST /astera-food-delivery-1536/api/upload`)
but writes files to the local filesystem (`public/uploads/`). Vercel serverless
functions have an ephemeral, read-only filesystem at runtime — uploads fail in
production and images are lost on redeploy.

## Solution

Upload images to the existing Cloudflare R2 bucket `authentic-parathas-assets`
(S3-compatible API, credentials already in `.env.local`).

## Design

- **Library**: `@aws-sdk/client-s3` (official AWS SDK works against R2's S3 API)
- **R2 client** (`app/src/lib/storage/r2.ts`):
  - Endpoint `https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com`, region `auto`
  - Read env with fallbacks: accountId from `CLOUDFLARE_ACCOUNT_ID`/`R2_ACCOUNT_ID`,
    secret from `R2_ACCESS_KEY_SECRET`/`R2_SECRET_ACCESS_KEY`, bucket from `R2_BUCKET`/`R2_BUCKET_NAME`
  - `uploadImage(file)` → key `menu/<timestamp>-<rand>.<ext>` with content-type
  - `getImageUrl(key)` → returns `${R2_PUBLIC_URL}/${key}` if a public CDN URL is set,
    else falls back to the internal proxy path `/astera-food-delivery-1536/api/images/<key>`
- **Upload route** (`app/src/app/astera-food-delivery-1536/api/upload/route.ts` — rewrite):
  - Keep admin auth + FormData parsing
  - Validate `image/*` and max 5 MB
  - Upload to R2, return `{ success, imageUrl }` (admin UI already consumes this — no UI change)
- **Image proxy** (`app/src/app/astera-food-delivery-1536/api/images/[...key]/route.ts` — new):
  - GET-only, sanitizes key (no `..`, no leading `/`)
  - Streams object from R2 with content-type + cache headers
  - Works immediately with a private bucket (no Cloudflare dashboard changes needed)
- **Env**: add `R2_BUCKET=authentic-parathas-assets` to `.env.local`;
  `R2_PUBLIC_URL` optional (direct CDN URLs when the custom domain is connected)

## Files

| File | Action |
|------|--------|
| `app/src/lib/storage/r2.ts` | new |
| `app/src/app/astera-food-delivery-1536/api/upload/route.ts` | rewrite |
| `app/src/app/astera-food-delivery-1536/api/images/[...key]/route.ts` | new |
| `app/.env.local` | add `R2_BUCKET` |

## Verification

- `npx tsc --noEmit` clean
- `npm run build` clean
- Manual: upload an image through admin UI in dev, confirm imageUrl returned and
  image renders (via proxy); confirm object lands in the R2 bucket
