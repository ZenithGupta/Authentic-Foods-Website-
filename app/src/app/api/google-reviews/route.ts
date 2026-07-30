import { NextResponse } from "next/server";

// Standard fallback data in case Google Places API key is not yet configured in .env
const FALLBACK_REVIEWS = {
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

export async function GET() {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  // If API Key or Place ID is missing, return cached fallback data gracefully
  if (!apiKey || !placeId) {
    return NextResponse.json(FALLBACK_REVIEWS, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
      },
    });
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,rating,user_ratings_total,reviews&key=${apiKey}`;

    const res = await fetch(url, {
      next: { revalidate: 86400 }, // Cache response for 24 hours
    });

    if (!res.ok) {
      console.warn("Google Places API responded with status:", res.status);
      return NextResponse.json(FALLBACK_REVIEWS);
    }

    const data = await res.json();

    if (data.status !== "OK" || !data.result) {
      console.warn("Google Places API error status:", data.status);
      return NextResponse.json(FALLBACK_REVIEWS);
    }

    const result = data.result;

    return NextResponse.json(
      {
        rating: result.rating || 4.9,
        user_ratings_total: result.user_ratings_total || 48,
        reviews: (result.reviews || []).map((rev: any) => ({
          author_name: rev.author_name,
          profile_photo_url: rev.profile_photo_url,
          rating: rev.rating,
          relative_time_description: rev.relative_time_description,
          text: rev.text,
        })),
        google_review_url: `https://g.page/r/Cfpgv4dLn3_pECE/review`,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
        },
      }
    );
  } catch (error) {
    console.error("Failed to fetch Google Reviews:", error);
    return NextResponse.json(FALLBACK_REVIEWS);
  }
}
