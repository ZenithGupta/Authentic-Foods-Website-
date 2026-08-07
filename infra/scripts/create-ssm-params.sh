#!/usr/bin/env bash
# =============================================================================
# One-time SSM Parameter Store setup for Authentic Foods (ap-south-1)
#
# Run from your own machine with ADMIN AWS credentials (NOT the deploy user):
#   1. cp ssm-vars.sample ssm.env
#   2. Fill every value in ssm.env
#   3. ./create-ssm-params.sh
#
# Idempotent — safe to re-run. Existing params are overwritten.
# SecureString params are encrypted with the default AWS-managed KMS key.
# =============================================================================
set -euo pipefail

REGION="${AWS_REGION:-ap-south-1}"
PREFIX="/authentic-parathas"

if [ ! -f ssm.env ]; then
  echo "ERROR: ssm.env not found. Copy ssm-vars.sample to ssm.env and fill it first." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source ssm.env
set +a

put_string() {
  aws ssm put-parameter --region "$REGION" --name "${PREFIX}/$1" --type String --value "$2" --overwrite
}

put_secure() {
  aws ssm put-parameter --region "$REGION" --name "${PREFIX}/$1" --type SecureString --value "$2" --overwrite
}

echo "Writing SSM parameters under ${PREFIX} (region ${REGION})..."

put_string  TURSO_DATABASE_URL      "${TURSO_DATABASE_URL:?missing}"
put_secure  TURSO_AUTH_TOKEN        "${TURSO_AUTH_TOKEN:?missing}"
put_string  ADMIN_USERNAME          "${ADMIN_USERNAME:?missing}"
put_secure  ADMIN_PASSWORD          "${ADMIN_PASSWORD:?missing}"
put_secure  AUTH_SECRET             "${AUTH_SECRET:?missing}"
put_string  CASHFREE_APP_ID         "${CASHFREE_APP_ID:?missing}"
put_secure  CASHFREE_SECRET_KEY     "${CASHFREE_SECRET_KEY:?missing}"
put_string  CASHFREE_ENV            "${CASHFREE_ENV:-SANDBOX}"
put_secure  GOOGLE_PLACES_API_KEY   "${GOOGLE_PLACES_API_KEY:-}"
put_string  GOOGLE_PLACE_ID         "${GOOGLE_PLACE_ID:-}"
put_string  GOOGLE_REVIEW_URL       "${GOOGLE_REVIEW_URL:-}"
put_string  R2_ACCOUNT_ID           "${R2_ACCOUNT_ID:?missing}"
put_secure  R2_ACCESS_KEY_ID        "${R2_ACCESS_KEY_ID:?missing}"
put_secure  R2_SECRET_ACCESS_KEY    "${R2_SECRET_ACCESS_KEY:?missing}"
put_string  R2_BUCKET               "${R2_BUCKET:-authentic-parathas-assets}"
put_string  R2_PUBLIC_URL           "${R2_PUBLIC_URL:-https://cdn.authenticparathas.in}"
put_string  PUBLIC_SITE_URL         "${PUBLIC_SITE_URL:-https://authenticparathas.in}"
put_secure  CRON_SECRET             "${CRON_SECRET:-}"

echo "Done. 18 parameters written to ${PREFIX}/*"
