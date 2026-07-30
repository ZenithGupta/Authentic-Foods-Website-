import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { syncReviewsToDb } from "@/lib/google-reviews";

export const dynamic = "force-dynamic";

function verifyVercelSignature(req: Request): boolean {
  const sig = req.headers.get("x-vercel-signature");
  if (!sig) return false;

  const parts = sig.split(",");
  let ts: string | null = null;
  let v1: string | null = null;

  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith("t=")) {
      ts = trimmed.slice(2);
    } else if (trimmed.startsWith("v1=")) {
      v1 = trimmed.slice(3);
    }
  }

  if (!ts || !v1) return false;

  const CRON_SECRET = process.env.CRON_SECRET;
  if (!CRON_SECRET) return false;

  const now = Math.floor(Date.now() / 1000);
  const t = parseInt(ts, 10);
  if (isNaN(t) || Math.abs(now - t) > 300) return false;

  const expected = crypto.createHmac("sha1", CRON_SECRET).update(`${ts}.`).digest("hex");

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
  } catch {
    return false;
  }
}

function isAuthorized(req: Request): boolean {
  const CRON_SECRET = process.env.CRON_SECRET;

  // 1. Vercel signature
  if (req.headers.has("x-vercel-signature")) {
    return verifyVercelSignature(req);
  }

  // 2. x-cron-secret header
  const headerSecret = req.headers.get("x-cron-secret");
  if (headerSecret && CRON_SECRET && headerSecret === CRON_SECRET) {
    return true;
  }

  // 3. ?secret= query param
  const { searchParams } = new URL(req.url);
  const querySecret = searchParams.get("secret");
  if (querySecret && CRON_SECRET && querySecret === CRON_SECRET) {
    return true;
  }

  // 4. Dev convenience: no CRON_SECRET set and not production
  if (!CRON_SECRET && process.env.NODE_ENV !== "production") {
    console.warn("CRON_SECRET not set; allowing unauthenticated sync-reviews call in dev");
    return true;
  }

  return false;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const { count, lastSyncedAt } = await syncReviewsToDb();
    return NextResponse.json({ synced: true, count, lastSyncedAt });
  } catch (e) {
    console.error("review sync failed:", e);
    return NextResponse.json(
      { synced: false, error: e instanceof Error ? e.message : String(e) },
      { status: 502 },
    );
  }
}