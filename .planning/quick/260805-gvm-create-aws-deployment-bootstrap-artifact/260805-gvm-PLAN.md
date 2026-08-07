---
quick_id: 260805-gvm
title: Create AWS deployment bootstrap artifacts
status: in-progress
created: 2026-08-05
---

# Quick Task: Create AWS deployment bootstrap artifacts

**Goal:** Produce the one-time bootstrap artifacts the user deploys from the AWS console for the Authentic Foods stack (frontend static export on Cloudflare R2, backend API on Lambda, CloudFront reverse proxy, Turso DB). Domain: `authenticparathas.in`, region `ap-south-1`.

**Locked decisions (from conversation):**
- Backend = Hono + Drizzle + Turso on a single Lambda (code ships later via CI; this task scaffolds infra only)
- Frontend = Next.js static export served from R2 via CloudFront (CloudFront Function rewrites `/` and extensionless paths to `index.html`)
- No S3 anywhere; no VPC; DNS on Cloudflare (grey-cloud for main domain)
- One-time infra done manually from console; CI deploy user gets least-privilege inline policy
- Lambda env vars reference SSM Parameter Store (`{{resolve:ssm:...}}` / `{{resolve:ssm-secure:...}}`)
- ACM cert created manually in us-east-1 (CloudFront requirement), ARN passed as stack parameter
- Lambda x86_64 (matches future GitHub Actions ubuntu-latest build runner → avoids libsql native binding mismatch); Node 22; 1024 MB; 30 s timeout
- CloudFront PriceClass_200 (includes Mumbai edges for Indian users)
- API path pattern: `/astera-food-delivery-1536/api/*` (app stays on subpath for v1)

## Task 1: Main CloudFormation template

**files:** `infra/template.yml`
**action:** Create `infra/template.yml` — single-stack template for ap-south-1 containing: Lambda function (placeholder ZipFile code, replaced by CI later) + IAM role + Function URL (AuthType AWS_IAM) + CloudFront OAC + CloudFront Function (index.html rewrite) + CloudFront distribution (R2 origin default + `/_next/static/*` long-cache; Lambda origin for `/astera-food-delivery-1536/api/*` no-cache, forward-all) + 3 custom cache policies + origin request policy + SSM-resolved env vars + outputs (distribution domain/id, function ARN/URL).
**verify:** YAML parses; references (`!Ref`, `!GetAtt`, `{{resolve:ssm:}}`) consistent; function URL domain extracted via `!Select [2, !Split ["/", !GetAtt ApiFunctionUrl.FunctionUrl]]`; OAC `OriginAccessControlOriginType: lambda`; `AWS::Lambda::Url` `AuthType: AWS_IAM`.
**done:** File written and committed.

## Task 2: Least-privilege IAM policy + R2 CORS + SSM helper script

**files:** `infra/iam-deploy-user.json`, `infra/r2-cors.json`, `infra/scripts/create-ssm-params.sh`, `infra/scripts/ssm.env.example`
**action:** 
- `iam-deploy-user.json`: inline policy with exactly 6 actions scoped to the Lambda function ARN (UpdateFunctionCode/GetFunction/GetFunctionConfiguration) + CloudFront distribution ARN (CreateInvalidation/GetInvalidation/ListInvalidations); placeholders `ACCOUNT_ID`, `DISTRIBUTION_ID`.
- `r2-cors.json`: S3-format CORS allowing PUT/GET/HEAD from `https://authenticparathas.in` + www.
- `scripts/create-ssm-params.sh`: reads `ssm.env`, runs `aws ssm put-parameter` for all 18 `/authentic-foods/*` params (String vs SecureString per secret-ness), region ap-south-1, idempotent (`--overwrite`).
- `scripts/ssm.env.example`: all param keys with placeholders + comments.
**verify:** Policy actions/ARNs match CFN outputs; env example keys match script + template references.
**done:** Files written and committed.

## Task 3: Console deploy guide + housekeeping

**files:** `infra/DEPLOY.md`, `.gitignore` (root), untrack `app/dev.db` + `app/prisma/dev.db`
**action:** 
- `infra/DEPLOY.md`: ordered console walkthrough — Phase 1 Cloudflare (R2 bucket, custom domain, R2 S3 keys, CORS), Phase 2 AWS prep (account ID/region), Phase 3 SSM params, Phase 4 ACM cert us-east-1 + Cloudflare CNAME validation, Phase 5 main stack deploy (params + CAPABILITY_IAM), Phase 6 DNS records in Cloudflare (grey-cloud), Phase 7 IAM deploy user + inline policy, Phase 8 GitHub secrets list, Phase 9 verification + troubleshooting.
- Root `.gitignore`: `clipboard.json`, `*.db`, `.DS_Store`.
- `git rm --cached app/dev.db app/prisma/dev.db`.
**verify:** Guide phases match template parameters/outputs; no secrets in committed files.
**done:** Files written, tracked db files untracked, committed.

## Deliverables
- `infra/template.yml`, `infra/iam-deploy-user.json`, `infra/r2-cors.json`, `infra/scripts/*`, `infra/DEPLOY.md`, root `.gitignore`
