---
quick_id: 260805-gvm
status: complete
created: 2026-08-05
completed: 2026-08-05
---

# Summary: Create AWS deployment bootstrap artifacts

## What was delivered

One-time bootstrap artifacts for deploying Authentic Foods on the target infra
(frontend static export on Cloudflare R2, Hono API on AWS Lambda, CloudFront
reverse proxy, Turso DB). Domain `authenticparathas.in`, region `ap-south-1`.

| File | Purpose |
|---|---|
| `infra/template.yml` | CloudFormation stack: Lambda (Node 22, x86_64, 1024 MB, placeholder code) + IAM role + private Function URL (`AWS_IAM`) + CloudFront OAC + CloudFront Function (index.html rewrite) + distribution (R2 origin default/`/_next/static/*`; Lambda origin `/astera-food-delivery-1536/api/*` no-cache forward-all) + 3 cache policies + origin request policy + 19 SSM-resolved env vars + 6 outputs |
| `infra/iam-deploy-user.json` | Least-privilege inline policy for CI user: 6 actions scoped to the Lambda function ARN + CloudFront distribution ARN |
| `infra/r2-cors.json` | R2 bucket CORS for browser uploads from authenticparathas.in (PUT/GET/HEAD) |
| `infra/scripts/create-ssm-params.sh` | Idempotent writer for the 18 `/authentic-foods/*` SSM params (String vs SecureString) |
| `infra/scripts/ssm-vars.sample` | Values template (copy to gitignored `ssm.env`) |
| `infra/DEPLOY.md` | 9-phase console walkthrough: Cloudflare R2 → SSM → ACM (us-east-1) → main stack → DNS → IAM user → GitHub secrets → verify → troubleshooting |
| `.gitignore` (root) | Adds `clipboard.json`, `*.db`, `ssm.env`; untracked `app/dev.db` + `app/prisma/dev.db` |

## Key decisions locked

- ACM cert created manually in us-east-1 (CloudFront requirement), ARN passed as parameter
- Lambda x86_64 (matches future ubuntu-latest CI runner → libsql native binding match)
- `PriceClass_200` (includes Mumbai edges); Node 22; 1024 MB; 30 s timeout
- Env secrets via SSM `{{resolve:ssm-secure:}}` — never in the template
- App stays on `/astera-food-delivery-1536` subpath for v1; API behavior matches
- OAC (`OriginAccessControlOriginType: lambda`) locks the function URL to CloudFront only

## Validation performed

- Template YAML structure parsed (11 resources, 2 origins, 3 behaviors, 19 env vars, OAC type lambda)
- bash -n on SSM script; JSON.parse on IAM + CORS files
- IAM policy = exactly 6 actions across 2 statements, ARN-scoped
- AWS CLI not usable locally (no credentials on this machine) — cfn-lint/validate-template deferred to console deploy

## Next steps (not in this task)

- User follows `infra/DEPLOY.md` Phases 1–9 from the consoles
- Then: code migration (Drizzle + Turso, Hono backend, Next static export) + GitHub Actions workflow (Lambda code deploy, R2 sync, drizzle push, CloudFront invalidation)
