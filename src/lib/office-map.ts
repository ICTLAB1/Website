/** The business's own Google Business Profile listing. */
export const GOOGLE_BUSINESS_PROFILE_URL = "https://www.google.com/maps?cid=2609714992727643814";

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
    directions: GOOGLE_BUSINESS_PROFILE_URL,
    profile: GOOGLE_BUSINESS_PROFILE_URL,
  };
}

/** The pages that embed the map, and so need the map host in their frame policy. */
export const MAP_PAGES = ["/contact", "/microsoft-partner-delhi", "/autodesk-reseller-delhi", "/adobe-reseller-delhi"];
