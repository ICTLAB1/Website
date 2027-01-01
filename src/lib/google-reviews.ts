import "server-only";

import { unstable_cache } from "next/cache";

import { tags } from "@/lib/cache";
import { GOOGLE_PLACE_ID, GOOGLE_PLACE_URL } from "@/lib/office-map";

/**
 * Our Google Business Profile rating and reviews, read from the Google Places API.
 *
 * ## What is and is not done with the data
 *
 * - The API key comes from `GOOGLE_PLACES_API_KEY`. With no key this returns null and the page falls back to the
 *   rating and count an administrator entered in settings.
 * - Google's terms ask that reviews are shown with their attribution and are not kept as our own content, so nothing
 *   is written to the database and nothing is copied by hand. The response is held in the framework's cache for a day
 *   and then fetched again.
 * - Nothing here is put into structured data. A rating this site states about itself is the self-served markup
 *   search engines penalise; the reviews are visible text only.
 */


/** The listing itself, where a visitor can check the rating and read every review. */
export const GOOGLE_PROFILE_URL = GOOGLE_PLACE_URL;

/** A day, which is also how often the live figures are refreshed. */
const ONE_DAY = 60 * 60 * 24;

export type GoogleReview = {
  author: string;
  authorUrl: string | null;
  rating: number;
  /** Google's own wording, such as "2 months ago". */
  when: string;
  text: string;
};

export type LiveGoogleReviews = {
  rating: number;
  count: number;
  url: string;
  reviews: GoogleReview[];
};

type PlacesResponse = {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: Array<{
    rating?: number;
    relativePublishTimeDescription?: string;
    text?: { text?: string };
    originalText?: { text?: string };
    authorAttribution?: { displayName?: string; uri?: string };
  }>;
};

/** Reads the Places API (New) for our place. Returns null on any failure, so the page falls back quietly. */
async function fetchFromGoogle(key: string): Promise<LiveGoogleReviews | null> {
  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${GOOGLE_PLACE_ID}`, {
      headers: {
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return null;
    return parseGoogleResponse((await response.json()) as PlacesResponse);
  } catch {
    return null;
  }
}

/** Exported for tests: turns the API's answer into what the page shows, dropping anything incomplete. */
export function parseGoogleResponse(data: PlacesResponse): LiveGoogleReviews | null {
  if (typeof data.rating !== "number" || typeof data.userRatingCount !== "number") return null;
  const reviews: GoogleReview[] = [];
  for (const review of data.reviews ?? []) {
    const text = review.text?.text ?? review.originalText?.text ?? "";
    const author = review.authorAttribution?.displayName ?? "";
    if (!text.trim() || !author.trim() || typeof review.rating !== "number") continue;
    reviews.push({
      author,
      authorUrl: review.authorAttribution?.uri ?? null,
      rating: review.rating,
      when: review.relativePublishTimeDescription ?? "",
      text: text.trim(),
    });
  }
  return { rating: data.rating, count: data.userRatingCount, url: data.googleMapsUri ?? GOOGLE_PROFILE_URL, reviews };
}

const cachedFetch = unstable_cache(async (key: string) => fetchFromGoogle(key), ["google-places-reviews"], {
  revalidate: ONE_DAY,
  tags: [tags.googleReviews],
});

/** The live figures and reviews, or null while no API key is set (or Google did not answer). */
export async function liveGoogleReviews(): Promise<LiveGoogleReviews | null> {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) return null;
  return cachedFetch(key);
}
