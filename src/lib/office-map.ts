/** The business's own Google Business Profile listing. */
export const GOOGLE_BUSINESS_PROFILE_URL = "https://www.google.com/maps?cid=2609714992727643814";

/** Our place on Google Maps; the live reviews are read for this place. */
export const GOOGLE_PLACE_ID = "ChIJPz614eADDTkRptaKgvWRNyQ";

/** Opens our Google Business Profile, where the rating and every review can be checked. */
export const GOOGLE_PLACE_URL = `https://www.google.com/maps/place/?q=place_id:${GOOGLE_PLACE_ID}`;

/**
 * The link that opens Google's "write a review" box straight away, supplied by the owner from the
 * Google Business Profile ("Ask for reviews" short link). The /review page's button points here.
 *
 * If it is ever cleared, the /review page falls back to the business's Google listing above, where
 * the "Write a review" button is shown.
 */
export const GOOGLE_REVIEW_URL = "https://g.page/r/CabWioL1kTckEBM/review";

/** Where the /review button points: the direct review link once set, otherwise the Google listing. */
export function googleReviewHref(): string {
  return GOOGLE_REVIEW_URL || GOOGLE_BUSINESS_PROFILE_URL;
}

/**
 * Map links for the office, built from the address in the site settings, so they can
 * never disagree with the address printed beside them.
 *
 * - `embed`: Google's keyless embed, for the iframe.
 * - `directions` and `profile`: the Google Business Profile listing itself (by its own `cid`),
 *   which carries the Directions button, the hours and the reviews. Not a search for the name
 *   and address, which could land on a different listing.
 */
export function officeMapLinks(input: { name: string; address: string }) {
  return {
    embed: `https://www.google.com/maps?q=${encodeURIComponent(`${input.name}, ${input.address}`)}&output=embed`,
    directions: GOOGLE_PLACE_URL,
    profile: GOOGLE_PLACE_URL,
  };
}

/** The pages that embed the map, and so need the map host in their frame policy. */
export const MAP_PAGES = ["/contact", "/microsoft-partner-delhi", "/autodesk-reseller-delhi", "/adobe-reseller-delhi"];
