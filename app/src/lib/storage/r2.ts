import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

/**
 * Cloudflare R2 object storage (S3-compatible API).
 *
 * Env vars (with aliases so both .env.local and infra/ssm.env naming work):
 *   accountId: CLOUDFLARE_ACCOUNT_ID | R2_ACCOUNT_ID
 *   accessKey: R2_ACCESS_KEY_ID
 *   secret:    R2_ACCESS_KEY_SECRET | R2_SECRET_ACCESS_KEY
 *   bucket:    R2_BUCKET | R2_BUCKET_NAME
 *   publicUrl: R2_PUBLIC_URL (optional — direct CDN base URL, e.g. https://cdn.example.in)
 */

function env(name: string, alias?: string): string {
  return (process.env[name] || (alias ? process.env[alias] : "") || "").trim().replace(/^["']|["']$/g, "");
}

export function getR2Config() {
  const accountId = env("CLOUDFLARE_ACCOUNT_ID", "R2_ACCOUNT_ID");
  const accessKeyId = env("R2_ACCESS_KEY_ID");
  const secretAccessKey = env("R2_ACCESS_KEY_SECRET", "R2_SECRET_ACCESS_KEY");
  const bucket = env("R2_BUCKET", "R2_BUCKET_NAME");
  const publicUrl = env("R2_PUBLIC_URL").replace(/\/$/, "");

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    publicUrl,
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    configured: Boolean(accountId && accessKeyId && secretAccessKey && bucket),
  };
}

let client: S3Client | null = null;

function getClient(): S3Client {
  if (client) return client;
  const { endpoint, accessKeyId, secretAccessKey } = getR2Config();
  client = new S3Client({
    endpoint,
    region: "auto",
    credentials: { accessKeyId, secretAccessKey },
  });
  return client;
}

/** Upload a file buffer to R2 under `menu/<timestamp>-<random>.<ext>`. */
export async function uploadImage(
  buffer: Buffer,
  contentType: string,
  ext: string
): Promise<string> {
  const { bucket } = getR2Config();
  const key = `menu/${Date.now()}_${Math.random().toString(36).substring(2, 8)}${ext}`;

  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return key;
}

/** Public URL for a stored object — direct CDN URL if configured, else internal proxy. */
export function getImageUrl(key: string): string {
  const { publicUrl } = getR2Config();
  if (publicUrl) return `${publicUrl}/${key}`;
  return `/astera-food-delivery-1536/api/images/${key}`;
}

/** Stream an object from R2 (used by the image proxy route). */
export async function getObject(key: string) {
  const { bucket } = getR2Config();
  return getClient().send(
    new GetObjectCommand({ Bucket: bucket, Key: key })
  );
}

/** Sanitize a storage key for use in URLs — blocks path traversal. */
export function sanitizeKey(input: string): string | null {
  const key = decodeURIComponent(input);
  if (!key || key.includes("..") || key.startsWith("/") || key.includes("\\")) {
    return null;
  }
  return key;
}
