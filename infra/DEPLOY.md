# Authentic Foods — One-Time Bootstrap Guide

Deploy the infrastructure manually from the AWS + Cloudflare consoles. Everything here is **one-time**; after this, CI/CD (GitHub Actions) handles code deploys only.

**Architecture:** CloudFront (reverse proxy) → R2 (static export frontend) + Lambda (Hono API) → Turso (DB)

```
Browser
  │
  ▼
CloudFront  https://authenticparathas.in
  ├── /*  →  R2 bucket via cdn.authenticparathas.in   (static export, CloudFront Function rewrites index.html)
  └── /astera-food-delivery-1536/api/*  →  Lambda Function URL (OAC-protected)
                                             └─ Turso · Cashfree · Google Places · R2 presign
```

**Region:** `ap-south-1` (Mumbai) for everything except the ACM certificate (must be `us-east-1`).

---

## Phase 1 — Cloudflare (≈15 min)

> Domain `authenticparathas.in` is already on Cloudflare (nameservers active). ✅

1. **R2 bucket** — R2 → *Create bucket* → name `authentic-parathas-assets` → region **APAC** → Create.
2. **Custom domain** — bucket → *Settings* → *Public access* → *Custom Domains* → **Connect Domain** → `cdn.authenticparathas.in` → Connect.
   - Cloudflare **auto-creates the DNS record** and provisions the SSL cert. No manual DNS step. ⏳ Wait for it to show *Active* (a minute or two).
3. **R2 API keys (least privilege)** — R2 → *Manage R2 API Tokens* → *Create API Token*:
   - Permission: **Object Read & Write**, scope to **only** `authentic-parathas-assets`
   - Copy **Access Key ID** + **Secret Access Key** → `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` (Phase 3)
   - Also grab your **Account ID** (dashboard sidebar) → `R2_ACCOUNT_ID`
4. **CORS** — bucket → *Settings* → *CORS Policy* → paste `infra/r2-cors.json` contents → Save. (Allows the browser to upload menu images directly to R2.)

---

## Phase 2 — AWS prep (≈5 min)

1. **Account ID** — console → your name (top right) → copy the 12-digit ID → `ACCOUNT_ID`.
2. **Region** — confirm selector shows **Asia Pacific (Mumbai) `ap-south-1`** (used for Phases 3 & 5).
3. *(Optional but convenient)* install the AWS CLI locally for Phase 3’s script.

---

## Phase 3 — SSM parameters (≈10 min)

The Lambda reads its config from these 18 SSM parameters. They split two ways:

- **10 `String` params** → resolved by CloudFormation straight into Lambda env vars (`{{resolve:ssm:...}}`) at deploy time.
- **8 `SecureString` params** → fetched by the Lambda **at runtime** via `ssm:GetParameters` (`WithDecryption: true`) on cold start. CloudFormation's `{{resolve:ssm-secure:...}}` is **not** supported on `AWS::Lambda::Function` → `Environment.Variables` (it only works on a few password fields like RDS/Redshift), so the template does not reference them — the function reads them itself. This keeps secrets encrypted at rest and out of CloudFormation/Lambda env config entirely.

> Keep all 8 secrets as **SecureString** — do **not** downgrade them to `String`. The stack already grants the Lambda role the SSM-read + KMS-decrypt permissions it needs (see Phase 5), so there is nothing extra to configure.

**Option A (console):** Systems Manager → Parameter Store → *Create parameter* × 18, per this table:

| Name | Type | Source |
|---|---|---|
| `/authentic-parathas/TURSO_DATABASE_URL` | String | `turso db show --url <db>` |
| `/authentic-parathas/TURSO_AUTH_TOKEN` | SecureString | `turso db tokens create <db>` |
| `/authentic-parathas/ADMIN_USERNAME` | String | you decide |
| `/authentic-parathas/ADMIN_PASSWORD` | SecureString | strong password |
| `/authentic-parathas/AUTH_SECRET` | SecureString | `openssl rand -base64 32` |
| `/authentic-parathas/CASHFREE_APP_ID` | String | Cashfree dashboard |
| `/authentic-parathas/CASHFREE_SECRET_KEY` | SecureString | Cashfree dashboard |
| `/authentic-parathas/CASHFREE_ENV` | String | `SANDBOX` (or `PRODUCTION`) |
| `/authentic-parathas/GOOGLE_PLACES_API_KEY` | SecureString | Google Cloud Console |
| `/authentic-parathas/GOOGLE_PLACE_ID` | String | Google Places |
| `/authentic-parathas/GOOGLE_REVIEW_URL` | String | Google Maps review URL |
| `/authentic-parathas/R2_ACCOUNT_ID` | String | Phase 1.3 |
| `/authentic-parathas/R2_ACCESS_KEY_ID` | SecureString | Phase 1.3 |
| `/authentic-parathas/R2_SECRET_ACCESS_KEY` | SecureString | Phase 1.3 |
| `/authentic-parathas/R2_BUCKET` | String | `authentic-parathas-assets` |
| `/authentic-parathas/R2_PUBLIC_URL` | String | `https://cdn.authenticparathas.in` |
| `/authentic-parathas/PUBLIC_SITE_URL` | String | `https://authenticparathas.in` |
| `/authentic-parathas/CRON_SECRET` | SecureString | `openssl rand -base64 32` (optional) |

**Option B (script, needs AWS CLI):** `cp infra/scripts/ssm-vars.sample infra/scripts/ssm.env` → fill → `./infra/scripts/create-ssm-params.sh` (idempotent; `ssm.env` is gitignored).

> ⚠️ If any **String** parameter is missing when the stack deploys, CloudFormation fails with a clear "SSM parameter … not found" error — that's the intended guard. Missing **SecureString** params surface later as a runtime error from the Lambda on first invocation (not at deploy time), since those are fetched by the function, not the template.

**Runtime secret loading (contract for the backend code).** The Lambda receives two helper env vars: `SSM_PARAM_PREFIX` (`/authentic-parathas/`) and `SECRETS_FROM_SSM` (a comma list of the 8 secret names). On cold start the Hono backend builds the full parameter names as `SSM_PARAM_PREFIX + name` for each entry in `SECRETS_FROM_SSM`, calls `ssm:GetParameters` with `WithDecryption: true`, caches the result in module scope, and exposes them alongside the plain env vars. The placeholder Lambda deployed by the stack ignores these — the fetch logic ships with the real backend via CI.

---

## Phase 4 — ACM certificate, us-east-1 (≈10 min + validation wait)

CloudFront requires its certificate to be in **US East (N. Virginia)**.

1. Console → region **us-east-1** → Certificate Manager → *Request* → *Request a public certificate*.
2. Domain names: `authenticparathas.in` and `www.authenticparathas.in` → **DNS validation** → Request.
3. Copy the **2 CNAME records** it shows (name → value, e.g. `_abc123.authenticparathas.in` → `_xyz.acm-validations.aws`).
4. Add both to **Cloudflare DNS** (your domain’s zone, DNS records → Add record, type CNAME, **grey-cloud / DNS only**).
5. Wait for ACM status → **Issued** (usually 5–15 min). Copy the **certificate ARN** (starts `arn:aws:acm:us-east-1:...`) → `AcmCertificateArn`.

---

## Phase 5 — Deploy the main stack (ap-south-1, ≈10 min)

1. Console → region **ap-south-1** → CloudFormation → *Create stack* → *With new resources*.
2. **Template is ready** → *Upload a template file* → `infra/template.yml` → Next.
3. Stack name: `authentic-parathas`.
4. Parameters:
   - `DomainName`: `authenticparathas.in`
   - `CdnDomainName`: `cdn.authenticparathas.in`
   - `AcmCertificateArn`: ARN from Phase 4
   - `ApiFunctionName`: `authentic-parathas-api` (default)
5. *Capabilities* → tick **"I acknowledge that AWS CloudFormation might create IAM resources"** → Create stack. (Required: the stack creates the Lambda execution role **with an inline policy** granting `ssm:GetParameter`/`ssm:GetParameters` on `/authentic-parathas/*` and `kms:Decrypt` on the default SSM KMS key via SSM — so the function can read its 8 SecureString secrets at runtime. No manual IAM step for this.)
6. Wait for **CREATE_COMPLETE** (≈5 min; the distribution takes a few minutes to deploy).
7. Open the **Outputs** tab → note `CloudFrontDistributionDomainName`, `CloudFrontDistributionId`, `ApiFunctionName`.

---

## Phase 6 — DNS records in Cloudflare (≈5 min)

Add to **Cloudflare DNS** (all **grey-cloud / DNS only** — CloudFront must serve visitors directly):

| Type | Name | Value |
|---|---|---|
| CNAME | `@` | `CloudFrontDistributionDomainName` (Outputs) |
| CNAME | `www` | `CloudFrontDistributionDomainName` (Outputs) |

Do **not** enable the orange proxy for these — CloudFront is already your CDN.

Verify: `https://authenticparathas.in/` → placeholder JSON from the Lambda (`{"ok":true,"note":"placeholder…"}`) and `https://cdn.authenticparathas.in/` → 404 until assets are synced (expected).

---

## Phase 7 — IAM deploy user (≈10 min)

This is the **only** AWS credential GitHub Actions will hold. It can update exactly one Lambda’s code and invalidate exactly one CloudFront cache — nothing else.

1. IAM → *Users* → *Create user* → name `github-actions-deploy` → Next.
2. *Permissions* → **Create inline policy** → JSON → paste `infra/iam-deploy-user.json` with:
   - `ACCOUNT_ID` → Phase 2.1
   - `DISTRIBUTION_ID` → `CloudFrontDistributionId` (Outputs)
3. *Security credentials* → **Create access key** → *Third-party service* → create → copy **Access Key ID** + **Secret** → `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` (Phase 8). Store safely; shown once.

---

## Phase 8 — GitHub secrets

Create a **private repo** (`authentic-parathas`) and add these to *Settings → Secrets and variables → Actions*:

| Secret | Value |
|---|---|
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Phase 7.3 |
| `AWS_REGION` | `ap-south-1` |
| `CLOUDFLARE_ACCOUNT_ID` | Phase 1.3 |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | Phase 1.3 (R2-scoped keys) |
| `R2_BUCKET` | `authentic-parathas-assets` |
| `R2_PUBLIC_URL` | `https://cdn.authenticparathas.in` |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | Phase 3 (also used by CI for schema push) |
| `PUBLIC_SITE_URL` | `https://authenticparathas.in` |

(Lambda runtime secrets live in SSM, not GitHub — CI only needs the ones above for builds, syncs, and schema pushes.)

---

## Phase 9 — Verify & hand off to CI

1. `curl https://authenticparathas.in/astera-food-delivery-1536/api/menu` → expect a JSON response (placeholder behavior may vary until real code ships).
2. The Lambda currently runs placeholder code — the **GitHub Actions workflow (next step)** replaces it with the real Hono API on every push.
3. After real code ships: configure **Cashfree dashboard** (`return_url` → `https://authenticparathas.in/astera-food-delivery-1536/order-status`, webhook → `https://authenticparathas.in/astera-food-delivery-1536/api/payments/webhook`) and add `authenticparathas.in` to the **Google Places API key** HTTP referrer restrictions.

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Stack fails: `SSM Secure reference is not supported in: [AWS::Lambda::Function/Properties/Environment/Variables/…]` | You hit this if any `{{resolve:ssm-secure:...}}` is placed in a Lambda env var — CloudFormation only allows `ssm-secure` on a few password fields (RDS/Redshift/etc.), never on Lambda env vars. The committed `infra/template.yml` already avoids this by fetching secrets at runtime instead — make sure you're deploying the latest template and haven't re-added an `ssm-secure` reference |
| Stack fails: `SSM parameter … not found` | A Phase 3 **String** parameter is missing/wrong name — fix and redeploy |
| Lambda returns `AccessDeniedException` on `ssm:GetParameters` / `kms:Decrypt` | The 8 SecureString params were deleted, or re-created under a different path, or encrypted with a customer-managed KMS key (not the default `alias/aws/ssm`). Recreate them under `/authentic-parathas/` as SecureString with the default key, or update the `ReadSecretsFromSSM` policy in the template to allow your CMK |
| CloudFront behavior shows `InvalidViewerCertificate` | `AcmCertificateArn` is not us-east-1, or the cert isn't *Issued* yet |
| `https://cdn.authenticparathas.in` 404 on root | Expected until assets sync (CI) — R2 serves exact keys, the CloudFront Function rewrites only through the main distribution |
| Cloudflare shows the domain as *Pending nameserver update* | Wait — propagation up to 48 h for `.in` |
| Lambda 403 direct URL | Expected — Function URL is `AWS_IAM`-auth’d, only CloudFront (OAC) can invoke |

## Files in `infra/`

| File | Purpose |
|---|---|
| `template.yml` | Main CloudFormation stack (Lambda + Function URL + OAC + CloudFront + cache policies + 10 SSM env refs + inline `ReadSecretsFromSSM` role policy for runtime secret fetch) |
| `iam-deploy-user.json` | Inline policy for the `github-actions-deploy` user (fill 2 placeholders) |
| `r2-cors.json` | CORS policy for the R2 bucket |
| `scripts/create-ssm-params.sh` | One-time SSM parameter writer (option B, Phase 3) |
| `scripts/ssm-vars.sample` | Template for the values file (copy to `ssm.env`, never commit) |
