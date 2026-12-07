/**
 * The date the TechZoid price list was last reviewed. Shown beside every price table as "Source:
 * TechZoid price list, last reviewed <date>". Update it whenever the price list is reviewed, so a
 * visitor (and a search engine) can see how fresh the figures are; it is not computed from the clock,
 * because a page that said "checked today" every day would be saying something nobody had done.
 */
export const PRICE_LIST_REVIEWED_ON = "2026-12-07";

export function priceListReviewedLabel(): string {
  return new Date(`${PRICE_LIST_REVIEWED_ON}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
