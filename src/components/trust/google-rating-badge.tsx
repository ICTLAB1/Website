import { getSiteConfig } from "@/lib/site-config";
import { isUae } from "@/lib/region-server";
import { GOOGLE_PROFILE_URL, liveGoogleReviews } from "@/lib/google-reviews";
import { googleRatingLabel } from "@/lib/trust";
import { cn } from "@/lib/utils";

/**
 * "★ 4.6 on Google · 24 reviews", linked to our Google Business Profile.
 *
 * The figures are the live ones from the Places API when a key is set, and otherwise the rating and count an
 * administrator entered in Settings. With neither, nothing renders. It is visible text only: no AggregateRating or
 * Review markup is written anywhere for our own reviews. India site only.
 */
export async function GoogleRatingBadge({
  className,
  onDark,
}: {
  className?: string;
  onDark?: boolean;
}) {
  if (await isUae()) return null;
  const [config, live] = await Promise.all([
    getSiteConfig(),
    liveGoogleReviews(),
  ]);
  const rating = live?.rating ?? config.google.rating;
  const count = live?.count ?? config.google.reviewCount;
  if (rating == null || count == null) return null;

  return (
    <a
      href={GOOGLE_PROFILE_URL}
      target="_blank"
      rel="noopener noreferrer"
      data-google-rating
      className={cn(
        "inline-flex items-center gap-1.5 text-meta font-medium underline-offset-2 hover:underline",
        onDark ? "text-white" : "text-graphite-900",
        className,
      )}
    >
      <span aria-hidden="true" className="text-shop-amber-500">
        ★
      </span>
      <span>{googleRatingLabel(rating, count).replace(/^★ /, "")}</span>
    </a>
  );
}
