import { GOOGLE_BUSINESS_PROFILE_URL } from "@/lib/office-map";

/**
 * The one place the public review figure lives.
 *
 * Shown as visible text only ("4.6★ on Google, 21 reviews") and linked to the
 * business's own Google listing, where a visitor can check it. It is never put
 * into structured data: a rating this site states about itself, with no
 * reviews of its own to back it, is the self-served markup search engines
 * penalise. Change the two numbers here when the listing changes and every
 * page that shows them follows.
 */
export const GOOGLE_RATING = {
  rating: 4.6,
  reviews: 21,
  url: GOOGLE_BUSINESS_PROFILE_URL,
} as const;

export function googleRatingLabel(): string {
  return `${GOOGLE_RATING.rating.toFixed(1)}★ on Google, ${GOOGLE_RATING.reviews} reviews`;
}

/** The year the company was founded, as the owner stated it. It matches the year in the company registration number. */
export const FOUNDED_YEAR = 2021;
