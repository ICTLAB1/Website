import { isUae } from "@/lib/region-server";
import { GOOGLE_PROFILE_URL, liveGoogleReviews } from "@/lib/google-reviews";
import { googleReviewHref } from "@/lib/office-map";
import { GoogleRatingBadge } from "@/components/trust/google-rating-badge";

/**
 * What customers say on Google, read live from the Places API and refreshed daily.
 *
 * Shown with Google's attribution, each reviewer's own name and the date wording Google returns. Nothing is stored or
 * copied into the site by hand. While no API key is set there is nothing live to show, so this renders nothing and the
 * rating badge elsewhere carries the admin-entered figures. India site only.
 */
export async function GoogleReviewsSection() {
  if (await isUae()) return null;
  const live = await liveGoogleReviews();
  if (!live || live.reviews.length === 0) return null;

  return (
    <section aria-labelledby="google-reviews" className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="google-reviews"
            className="text-[1.5rem] font-bold text-graphite-900"
          >
            What customers say on Google
          </h2>
          <div className="mt-1">
            <GoogleRatingBadge />
          </div>
        </div>
        <a
          href={googleReviewHref()}
          target="_blank"
          rel="noopener noreferrer"
          className="text-meta font-semibold text-accent-700 underline underline-offset-2"
        >
          Review us on Google
        </a>
      </div>
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {live.reviews.map((review, index) => (
          <li
            key={`${review.author}-${index}`}
            className="flex flex-col rounded-(--radius-lg) border border-line bg-white p-5"
          >
            <p
              className="text-shop-amber-500"
              aria-label={`${review.rating} out of 5 stars`}
            >
              {"★".repeat(Math.round(review.rating))}
            </p>
            <blockquote className="mt-2 flex-1 text-[16px] leading-relaxed text-ink-700">
              {review.text}
            </blockquote>
            <p className="mt-3 text-meta text-ink-600">
              {review.authorUrl ? (
                <a
                  href={review.authorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-graphite-900 hover:underline"
                >
                  {review.author}
                </a>
              ) : (
                <span className="font-semibold text-graphite-900">
                  {review.author}
                </span>
              )}
              {review.when ? <span> · {review.when}</span> : null}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13.5px] text-ink-500">
        Reviews from{" "}
        <a
          href={live.url || GOOGLE_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Google
        </a>
        . Shown as Google returns them and refreshed daily.
      </p>
    </section>
  );
}
