"use client";

import { useEffect, useState } from "react";

interface Review {
  author_name: string;
  profile_photo_url: string;
  rating: number;
  relative_time_description: string;
  text: string;
}

interface GoogleReviewsData {
  rating: number;
  user_ratings_total: number;
  reviews: Review[];
  google_review_url: string;
}

export function GoogleReviewsSection() {
  const [data, setData] = useState<GoogleReviewsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchReviews() {
      try {
        const res = await fetch("/api/google-reviews");
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error("Failed to load Google Reviews:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchReviews();
  }, []);

  const rating = data?.rating || 4.9;
  const reviewCount = data?.user_ratings_total || 48;
  const reviews = (data?.reviews || [])
    .filter((rev) => rev.rating >= 4 && rev.text && rev.text.trim().length > 0)
    .slice(0, 4);
  const googleUrl = data?.google_review_url || "https://g.page/r/Cfpgv4dLn3_pECE/review";

  return (
    <section className="py-16 bg-gradient-to-b from-amber-50/40 to-orange-50/20" id="google-reviews">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header with Google Badge */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-full border border-amber-200/60 shadow-xs mb-3">
              {/* Google G SVG */}
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span className="text-xs font-semibold text-gray-800 tracking-wide uppercase">
                Google Customer Reviews
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-gray-900 tracking-tight">
              Loved by Food Lovers in Bangalore
            </h2>
            <p className="text-gray-600 mt-2 text-base max-w-xl">
              Real reviews from real customers on Google Maps. Read what people say about our fresh, homemade parathas.
            </p>
          </div>

          {/* Rating Summary Card */}
          <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-amber-200/80 shadow-xs shrink-0">
            <div className="text-center sm:text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-3xl font-bold text-gray-900">{rating}</span>
                <div className="flex text-amber-400 text-lg">
                  {"★".repeat(Math.round(rating))}
                </div>
              </div>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Based on {reviewCount}+ Google reviews
              </p>
            </div>
            <div className="h-10 w-[1px] bg-gray-200"></div>
            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 transition-colors rounded-xl shadow-xs"
            >
              Write a Review →
            </a>
          </div>
        </div>

        {/* Review Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-gray-200/70 rounded-2xl"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {reviews.map((rev, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-amber-300 transition-all duration-200"
              >
                <div>
                  {/* Rating Stars & Relative Time */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex text-amber-400 text-sm">
                      {"★".repeat(rev.rating)}
                    </div>
                    <span className="text-[11px] text-gray-400 font-medium">
                      {rev.relative_time_description}
                    </span>
                  </div>

                  {/* Review Text */}
                  <p className="text-gray-700 text-sm line-clamp-4 leading-relaxed mb-4">
                    "{rev.text}"
                  </p>
                </div>

                {/* Author Info */}
                <div className="flex items-center gap-3 pt-3 border-t border-gray-100 mt-auto">
                  <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-xs shrink-0">
                    {rev.author_name ? rev.author_name[0].toUpperCase() : "G"}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-gray-900 truncate">
                      {rev.author_name}
                    </h4>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <svg className="w-2.5 h-2.5 text-blue-500 inline" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                      </svg>
                      Verified Google Reviewer
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer CTA link */}
        <div className="text-center mt-10">
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-amber-700 hover:text-amber-800 transition-colors"
          >
            <span>See all customer reviews on Google Maps</span>
            <span>→</span>
          </a>
        </div>

      </div>
    </section>
  );
}
