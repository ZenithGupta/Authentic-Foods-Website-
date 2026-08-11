/**
 * Google Places reviews — cached in DB and refreshed on a 24h poll.
 * Uses the Places API (New) v1 endpoint. A cron endpoint triggers
 * syncReviewsToDb() every 24h. On-request, stale data triggers a
 * self-heal before the response is served.
 */
import prisma from "@/lib/prisma";

export interface ApiReview {
  author_name: string;
  profile_photo_url: string;
  rating: number;
  relative_time_description: string;
  text: string;
}

export interface ApiReviews {
  rating: number;
  user_ratings_total: number;
  reviews: ApiReview[];
  google_review_url: string;
}

export const FALLBACK_REVIEWS: ApiReviews = {
  rating: 4.9,
  user_ratings_total: 48,
  reviews: [
    {
      author_name: "Rahul Sharma",
      profile_photo_url: "https://lh3.googleusercontent.com/a/default-user=s128-c",
      rating: 5,
      relative_time_description: "a week ago",
      text: "Authentic, piping hot parathas! Tastes just like home. The Aloo Paratha with white butter is absolute perfection.",
    },
    {
      author_name: "Priya Venkatesh",
      profile_photo_url: "https://lh3.googleusercontent.com/a/default-user=s128-c",
      rating: 5,
      relative_time_description: "2 weeks ago",
      text: "Ordered Paneer & Onion Parathas for family dinner. Packaging was great, hot and delicious. Highly recommended!",
    },
    {
      author_name: "Ankit Verma",
      profile_photo_url: "https://lh3.googleusercontent.com/a/default-user=s128-c",
      rating: 5,
      relative_time_description: "a month ago",
      text: "Best parathas in the area! Super fresh ingredients, great hygiene, and prompt delivery through WhatsApp.",
    },
    {
      author_name: "Sneha Patel",
      profile_photo_url: "https://lh3.googleusercontent.com/a/default-user=s128-c",
      rating: 5,
      relative_time_description: "a month ago",
      text: "Crispy outside, stuffed generously inside. Definitely ordering again for our morning breakfast!",
    },
  ],
  google_review_url: "https://g.page/r/Cfpgv4dLn3_pECE/review",
};

export const REVIEW_SYNC_TTL_MS: number = 86_400_000;

interface GoogleReviewRow {
  authorName: string;
  profilePhotoUrl: string;
  rating: number;
  relativeTimeDescription: string;
  text: string;
  reviewTime: number | null;
}

interface FetchResult {
  rating: number;
  userRatingsTotal: number;
  googleReviewUrl: string;
  reviews: GoogleReviewRow[];
}

/**
 * Fetch raw reviews from Google Places API (New) v1.
 * Throws on missing env vars, HTTP errors, or missing place data.
 */
async function fetchReviewsFromGoogle(): Promise<FetchResult> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!apiKey) {
    throw new Error("GOOGLE_PLACES_API_KEY is not set in environment");
  }
  if (!placeId) {
    throw new Error("GOOGLE_PLACE_ID is not set in environment");
  }

  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;

  const res = await fetch(url, {
    cache: "no-store",
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "displayName,rating,userRatingCount,reviews",
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Google Places API returned HTTP ${res.status}: ${res.statusText}${body ? ` — ${body}` : ""}`,
    );
  }

  const data = await res.json();

  if (!data) {
    throw new Error("Google Places API response missing place data");
  }

  const googleReviewUrl =
    process.env.GOOGLE_REVIEW_URL ||
    "https://g.page/r/Cfpgv4dLn3_pECE/review";

  const reviews: GoogleReviewRow[] = (data.reviews ?? []).map(
    (rev: {
      authorAttribution?: { displayName?: string; photoUri?: string };
      rating?: number;
      relativePublishTimeDescription?: string;
      text?: { text?: string };
      publishTime?: string;
    }) => ({
      authorName: rev.authorAttribution?.displayName ?? "",
      profilePhotoUrl: rev.authorAttribution?.photoUri ?? "",
      rating: rev.rating ?? 0,
      relativeTimeDescription: rev.relativePublishTimeDescription ?? "",
      text: rev.text?.text ?? "",
      reviewTime: rev.publishTime
        ? Math.floor(new Date(rev.publishTime).getTime() / 1000)
        : null,
    }),
  );

  return {
    rating: data.rating ?? 0,
    userRatingsTotal: data.userRatingCount ?? 0,
    googleReviewUrl,
    reviews,
  };
}

export async function syncReviewsToDb(): Promise<{
  count: number;
  lastSyncedAt: Date;
}> {
  const { rating, userRatingsTotal, googleReviewUrl, reviews } =
    await fetchReviewsFromGoogle();

  const now = new Date();

  // Fetch existing reviews to avoid duplicates
  const existingReviews = await prisma.googleReview.findMany({
    select: { authorName: true, reviewTime: true },
  });

  const newReviews = reviews.filter((r) => {
    return !existingReviews.some(
      (er) => er.authorName === r.authorName && er.reviewTime === r.reviewTime
    );
  });

  await prisma.$transaction([
    ...(newReviews.length > 0
      ? [
          prisma.googleReview.createMany({
            data: newReviews.map((r) => ({
              authorName: r.authorName,
              profilePhotoUrl: r.profilePhotoUrl,
              rating: r.rating,
              relativeTimeDescription: r.relativeTimeDescription,
              text: r.text,
              reviewTime: r.reviewTime,
            })),
          }),
        ]
      : []),
    prisma.reviewSyncMeta.upsert({
      where: { id: "singleton" },
      update: {
        rating,
        userRatingsTotal,
        googleReviewUrl,
        lastSyncedAt: now,
        status: "success",
        lastError: null,
      },
      create: {
        id: "singleton",
        rating,
        userRatingsTotal,
        googleReviewUrl,
        lastSyncedAt: now,
        status: "success",
      },
    }),
  ]);

  return { count: reviews.length, lastSyncedAt: now };
}

export async function getCachedReviews(): Promise<{
  data: ApiReviews | null;
  lastSyncedAt: Date | null;
}> {
  const meta = await prisma.reviewSyncMeta.findUnique({
    where: { id: "singleton" },
  });

  if (!meta) {
    return { data: null, lastSyncedAt: null };
  }

  const rows = await prisma.googleReview.findMany({
    orderBy: [{ reviewTime: "desc" }, { syncedAt: "asc" }],
  });

  const data: ApiReviews = {
    rating: meta.rating,
    user_ratings_total: meta.userRatingsTotal,
    reviews: rows.map((r) => ({
      author_name: r.authorName,
      profile_photo_url: r.profilePhotoUrl,
      rating: r.rating,
      relative_time_description: r.relativeTimeDescription,
      text: r.text,
    })),
    google_review_url: meta.googleReviewUrl,
  };

  return { data, lastSyncedAt: meta.lastSyncedAt };
}

export function isStale(lastSyncedAt: Date | null): boolean {
  return (
    !lastSyncedAt ||
    Date.now() - lastSyncedAt.getTime() > REVIEW_SYNC_TTL_MS
  );
}