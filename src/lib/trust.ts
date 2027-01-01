/**
 * Small, pure helpers for the trust statements on the site.
 *
 * The figures themselves are not here. The Google rating and review count, and the year the company started, are
 * entered in the admin panel (Settings) and read through `getSiteConfig`; the block that shows each stays hidden until
 * its value is entered, so a number nobody supplied can never appear.
 */

/** "★ 4.6 on Google · 24 reviews" — visible text only, never put into structured data. */
export function googleRatingLabel(rating: number, count: number): string {
  return `★ ${rating.toFixed(1)} on Google · ${count} ${count === 1 ? "review" : "reviews"}`;
}

/** "Since 2021", or null while no year is set. */
export function sinceLabel(year: number | null | undefined): string | null {
  return year ? `Since ${year}` : null;
}
