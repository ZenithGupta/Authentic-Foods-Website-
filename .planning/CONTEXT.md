# Authentic Foods — Deployment Context

**Last updated:** 2026-08-05
**Domain:** `authenticparathas.in` (registered on GoDaddy, DNS on Cloudflare)
**Region:** `ap-south-1` (Mumbai)

---

## 1. Architecture Overview

The app is being restructured from a single Next.js server (frontend + backend) into a **split architecture** optimized for Lambda:

```
Browser
  │
  ▼
CloudFront (authenticparathas.in)          ← reverse proxy, TLS, caching
  ├── /*  →  R2 (cdn.authenticparathas.in) ← static Next.js export (HTML/JS/CSS/images)
  │           └─ CloudFront Function rewrites / → /index.html for SPA
  └── /astera-food-delivery-1536/api/*  →  Lambda Function URL (OAC-protected)
                                              └─ Hono app + Drizzle ORM + Turso
                                                 ├─ Cashfree (payments)
                                                 ├─ Google Places (reviews)
                                                 └─ R2 (presigned URL generation for uploads)
```

**Key insight:** Every page in the codebase is `"use client"` — the frontend is already a pure SPA. Prisma is used only in API routes. This means:
- **Frontend** → `next build` with `output: "export"` → static files → R2 → served at CloudFront edge (zero cold starts)
- **Backend** → Hono API server on Lambda → handles all `/api/*` routes (tiny bundle, ~8–15 MB zipped)

**Why not OpenNext/SST:** Current OpenNext AWS adapter targets Next.js 15; Next 16 adapter still in active development. Also OpenNext hardwires S3 for static assets (conflicts with R2-only constraint). Lambda Web Adapter was considered but the SPA export approach is simpler and smaller.

---

## 2. Technology Stack (post-migration)

| Layer | Current | Target |
|---|---|---|
| Frontend framework | Next.js 16.2 (App Router) | Same — but `output: "export"` (static SPA) |
| Backend framework | Next.js API routes | **Hono** on Lambda (hono/aws-lambda adapter) |
| ORM | Prisma 5.22 + SQLite | **Drizzle ORM** + @libsql/client → Turso |
| Database | Local SQLite file | **Turso** (libSQL, Mumbai region, free tier: 9 GB, 500M reads/25M writes/mo) |
| File uploads | Local disk (public/uploads/) | **R2 presigned PUT URLs** (browser uploads direct to R2, bypasses Lambda) |
| Auth | NextAuth v4 (JWT) | **Custom JWT** via `jose` (~40 lines, httpOnly cookie) |
| Cron | Vercel cron (Google reviews sync) | **Dropped for now** — endpoint stays callable manually via `?secret=` |
| Hosting | Vercel | **AWS Lambda** (backend) + **Cloudflare R2** (frontend) + **CloudFront** (proxy) |
| CI/CD | None | **GitHub Actions** (private repo, Pro plan, 3,000 min/mo) |
| Payments | Cashfree (sandbox) | Same — isolated module, clean interface |
| Static assets | public/ on same server | **R2 bucket** (`authentic-parathas-assets`) via CloudFront |

---

## 3. Limits & Constraints (verified via web research)

| Component | Key limits | Impact |
|---|---|---|
| **Lambda zip** | 50 MB zipped (direct upload) / 250 MB unzipped | Backend ~8–15 MB zipped (Drizzle is pure TS, no native engine) ✅ |
| **Lambda memory** | 128 MB – 10,240 MB | Use 1024 MB |
| **Lambda timeout** | 900 s max | SSR pages way under; API routes need <30 s |
| **Lambda response** | 6 MB buffered / 200 MB streaming (function URLs) | HTML pages fine |
| **Lambda env vars** | 4 KB total | ~19 vars — fine |
| **CloudFront request body** | Up to 50 GB | Uploads bypass via R2 presigned URLs |
| **CloudFront origin timeout** | 10 min idle | Fine |
| **R2** | 5 TiB/object, 5 GiB single PUT; free 10 GB-month, 1M Class A + 10M Class B ops, free egress | Images tiny; free tier ample |
| **Turso** | 9 GB storage, 500 DBs, 3 locations, ~500M reads/25M writes/mo | Pick Mumbai; generous |
| **Turso + Drizzle** | `drizzle-kit push` works directly with Turso ✅ | Unlike Prisma (migrate not supported on Turso) |
| **GitHub Actions (Pro)** | 3,000 min/mo, 40 concurrent, cron min 5-min | ~6–10 min/deploy → ~300–500 deploys/mo |
| **Next.js 16** | Node ≥20.9; Turbopack default | Prisma+Turbopack has known breakage → Drizzle avoids it entirely |

---

## 4. Infrastructure Status

### ✅ Done (one-time bootstrap artifacts in repo)

| File | Status | Purpose |
|---|---|---|
| `infra/template.yml` | ✅ Committed | CloudFormation stack: Lambda + Function URL (AWS_IAM) + OAC + CloudFront Function (index.html rewrite) + distribution (R2 + Lambda origins) + 3 cache policies + origin request policy + 19 SSM-resolved env vars |
| `infra/iam-deploy-user.json` | ✅ Committed | Least-privilege IAM inline policy for CI user (6 actions: Lambda update-function-code + CloudFront invalidation, scoped to specific ARNs) |
| `infra/r2-cors.json` | ✅ Committed | CORS policy for R2 bucket (PUT/GET/HEAD from authenticparathas.in) |
| `infra/scripts/create-ssm-params.sh` | ✅ Committed | One-time SSM parameter writer (reads ssm.env, writes 18 params) |
| `infra/scripts/ssm-vars.sample` | ✅ Committed | Template for the values file |
| `infra/DEPLOY.md` | ✅ Committed | 9-phase console walkthrough with troubleshooting |

### ⏳ Pending (user needs to do from consoles)

| Phase | What | Where | Status |
|---|---|---|---|
| 1 | R2 bucket + custom domain + S3 keys + CORS | Cloudflare dashboard | User partially done (domain active, R2 bucket created as `authentic-parathas-assets`) |
| 2 | AWS Account ID | AWS console | Done (user has account) |
| 3 | 18 SSM parameters | AWS SSM console or script | Pending |
| 4 | ACM cert (us-east-1) + Cloudflare CNAME validation | AWS ACM + Cloudflare DNS | Pending |
| 5 | Deploy CloudFormation stack (ap-south-1) | AWS CloudFormation console | Pending |
| 6 | DNS CNAMEs (authenticparathas.in + www → CloudFront) | Cloudflare DNS (grey-cloud) | Pending |
| 7 | IAM deploy user + inline policy | AWS IAM console | Pending |
| 8 | GitHub repo + secrets | GitHub | Pending |
| 9 | Verify placeholder + configure Cashfree/Google | Cashfree + Google Cloud | Pending |

See `infra/DEPLOY.md` for the full click-by-click walkthrough.

---

## 5. Codebase Changes Needed (not yet implemented)

### A. Database → Drizzle ORM + Turso

- Install `drizzle-orm` + `@libsql/client` + `drizzle-kit`
- Port Prisma schema to Drizzle schema (`drizzle/schema.ts`)
- Update `lib/prisma.ts` → `lib/db.ts` (Drizzle client with Turso adapter)
- `drizzle-kit push` works directly against Turso (unlike Prisma)
- Existing migrations (SQLite) apply to Turso via `turso db shell` (libSQL is SQLite-compatible)

### B. Backend → Hono on Lambda

- New `backend/` package with Hono app
- Port all 12 API routes from `src/app/astera-food-delivery-1536/api/*` to Hono handlers
- Same JSON contracts — frontend barely changes (just base URL if needed)
- Auth: replace NextAuth with minimal JWT-cookie auth via `jose`
- Upload route: generate R2 presigned PUT URL (S3-compatible API)
- Cashfree module: keep as-is (already isolated)
- Google reviews: keep as-is

### C. Frontend → Static Export

- `next.config.ts`: `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`
- Delete `middleware.ts` (not allowed in export)
- `robots.ts` → `public/robots.txt` (route handlers not supported in export)
- `providers.tsx` → remove `SessionProvider`
- Login page → call `/api/auth/login` (Hono endpoint) instead of next-auth `signIn`
- Admin pages → add client-side 401 redirect logic
- Upload flow → get presigned URL, PUT directly to R2

### D. Housekeeping (already done)

- ✅ `dev.db` files untracked from git
- ✅ Root `.gitignore` added (clipboard.json, *.db, ssm.env)
- ✅ `vercel.json` can be deleted (cron dropped)

---

## 6. Key Decisions Locked

| Decision | Rationale |
|---|---|
| Hono (not Express) for backend | ~14 KB, zero deps, native Lambda adapter, 3–5× Express throughput |
| Drizzle (not Prisma) for ORM | Pure TS, no native engine binary (Lambda-friendly), native Turso support, `drizzle-kit push` works with Turso |
| Static export (not SSR on Lambda) | All pages are `"use client"` — zero cold starts for page loads, tiny Lambda bundle |
| x86_64 Lambda (not arm64) | Matches GitHub Actions ubuntu-latest build runner — avoids @libsql/client native binding mismatch |
| ACM cert created manually in us-east-1 | CloudFront requires us-east-1 cert; DNS on Cloudflare (no Route53) means CFN can't auto-validate |
| OAC (not public function URL) | Locks Lambda to CloudFront-only access via SigV4 |
| PriceClass_200 | Includes Mumbai edges for Indian users |
| Custom JWT auth (not NextAuth) | Works on static frontend + Hono backend; ~40 lines with `jose` |
| R2 presigned URLs for uploads | Bypasses Lambda 6 MB request body limit; browser PUTs direct to R2 |
| Cron dropped for now | Endpoint stays callable manually; add scheduling later |
| App stays on `/astera-food-delivery-1536` subpath | Less code churn for v1; can restructure to root later |
| `ap-south-1` region | Closest to Indian users; AWS free tier eligible |

---

## 7. File Inventory

```
infra/
  template.yml              ← CloudFormation stack (Lambda + CloudFront + OAC + policies)
  iam-deploy-user.json      ← Least-privilege inline policy for CI user
  r2-cors.json              ← R2 bucket CORS policy
  DEPLOY.md                 ← 9-phase console deployment walkthrough
  scripts/
    create-ssm-params.sh    ← One-time SSM parameter writer
    ssm-vars.sample         ← Values template (copy to ssm.env, never commit)

app/                        ← Next.js frontend (becomes static export)
  src/app/astera-food-delivery-1536/  ← Ordering app (all client components)
  src/app/page.tsx          ← Landing page
  prisma/schema.prisma      ← Current Prisma schema (to be ported to Drizzle)

backend/                    ← [NOT YET CREATED] Hono API server
```

---

## 8. Next Steps

1. **User:** Complete `infra/DEPLOY.md` Phases 1–9 (Cloudflare R2 + SSM + ACM + CloudFormation + DNS + IAM + GitHub secrets)
2. **Code migration:** Port Prisma → Drizzle, create Hono backend, configure static export
3. **CI/CD:** GitHub Actions workflow (build frontend → sync R2, build backend → Lambda deploy, drizzle-kit push)
4. **Post-deploy:** Configure Cashfree return_url/webhook, Google API key referrer restriction

---

## 9. Research Sources

All claims verified via web search against official docs:
- AWS Lambda limits: [docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html)
- CloudFront OAC for Lambda: [docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html)
- CloudFront Function URL rewrite: [aws.amazon.com/blogs/networking-and-content-delivery/implementing-default-directory-indexes-in-amazon-s3-backed-amazon-cloudfront-origins-using-cloudfront-functions/](https://aws.amazon.com/blogs/networking-and-content-delivery/implementing-default-directory-indexes-in-amazon-s3-backed-amazon-cloudfront-origins-using-cloudfront-functions/)
- R2 limits: [developers.cloudflare.com/r2/platform/limits/](https://developers.cloudflare.com/r2/platform/limits/)
- Turso + Drizzle: [docs.turso.tech/sdk/ts/orm/drizzle](https://docs.turso.tech/sdk/ts/orm/drizzle)
- Hono on Lambda: [hono.dev/docs/getting-started/aws-lambda](https://hono.dev/docs/getting-started/aws-lambda)
- Next.js static export: [nextjs.org/docs/app/guides/static-exports](https://nextjs.org/docs/app/guides/static-exports)
- ACM + CloudFront: [docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cnames-and-https-requirements.html](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cnames-and-https-requirements.html)
- GitHub Actions Pro limits: [docs.github.com/en/get-started/learning-about-github/githubs-plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)
