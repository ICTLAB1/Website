/**
 * Real customer quotes, and nothing else.
 *
 * ## How this works
 *
 * Add an entry below only when a customer has told us, in writing, that we may
 * publish their words. Set `permissionConfirmed` to `true` at that point and not
 * before. An entry whose permission is `false` is never shown anywhere.
 *
 * Which page shows a quote:
 *  - give `productSlug` (for example "autocad") to show it on that product page;
 *  - give `brandSlug` (for example "autodesk") to show it on that brand's page,
 *    on every product page of that brand, and on the main Microsoft 365, Adobe
 *    and Autodesk pages;
 *  - give both and it shows on the product page and on the brand's own pages.
 *
 * While this list has no confirmed entry, no "What customers say" heading or box
 * appears on any page. There are deliberately no sample quotes: a made-up quote
 * is a fake endorsement the moment it is published.
 *
 * Quote text goes in exactly as the customer wrote it. Do not shorten or tidy it.
 *
 * Example of one entry (keep it commented out; copy it, fill it in with real
 * details and remove the slashes):
 *
 * {
 *   quote: "…the customer's own words…",
 *   personName: "…",
 *   jobTitle: "…",
 *   company: "…",
 *   city: "…",
 *   productBought: "…",          // the product's name as the customer bought it
 *   date: "2026-01-15",          // the day they said it, as year-month-day
 *   permissionConfirmed: true,   // only after they agreed in writing
 *   productSlug: "…",            // optional, see above
 *   brandSlug: "…",              // optional, see above
 * },
 */
export type Testimonial = {
  quote: string;
  personName: string;
  jobTitle: string;
  company: string;
  city: string;
  productBought: string;
  date: string;
  permissionConfirmed: boolean;
  productSlug?: string;
  brandSlug?: string;
};

export const TESTIMONIALS: Testimonial[] = [];
