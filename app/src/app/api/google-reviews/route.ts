import { NextResponse } from "next/server";
import { getCachedReviews, isStale, syncReviewsToDb, FALLBACK_REVIEWS } from "@/lib/google-reviews";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, lastSyncedAt } = await getCachedReviews();

    if (!data || isStale(lastSyncedAt)) {
      // stale-while-revalidate self-heal: respond fast, refresh in background
      void syncReviewsToDb().catch((e) => console.error("background review sync failed:", e));
      return NextResponse.json(data ?? FALLBACK_REVIEWS, {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      });
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (e) {
    console.error("google-reviews route failed:", e);
    return NextResponse.json(FALLBACK_REVIEWS);
  }
}