/**
 * Which faceted catalogue URLs a crawler is asked not to fetch.
 *
 * ## Why this exists, and why it replaces "noindex alone"
 *
 * On 22 October the `Disallow` rules for the filter URLs were removed on the
 * argument that `noindex` does the same job and a `Disallow` stops a crawler
 * reading it. Half of that is true and the other half cost real money. A
 * `noindex` keeps a page out of the index; it does nothing about *fetching* it,
 * and the fetching is the cost. Every brand × category × series × sort
 * combination the interface can build is a distinct URL, each linked from the
 * one before it, and Search Console reported about 257,000 of them discovered
 * between late October and mid November — a crawl budget spent on near-copies
 * of one listing while real pages wait.
 *
 * So the explosion is blocked, and only the explosion:
 *
 * - **Any catalogue URL with two or more parameters** (`?brand=x&category=y`).
 *   That is where the multiplication happens; a single facet is one URL per
 *   value, a pair is their product.
 * - **The parameters that exist only to reorder or narrow a view** — sort,
 *   series, form factor, availability, licence, price band, free-text query —
 *   even on their own.
 *
 * What stays crawlable on purpose:
 *
 * - `/products` itself, and `/products?category=x` / `?brand=x` / `?page=n`.
 *   One URL per category or brand is a small, bounded set, and the site's own
 *   category cards link to them.
 * - `/hardware?family=laptops|desktops|servers`. Those three are indexable
 *   landing pages with their own titles, and a rule that caught them would
 *   remove pages the site is trying to rank. Only combinations *beside* a family
 *   are blocked.
 *
 * Indexation is still decided per view by `generateMetadata`; this only stops
 * the crawl of the views that decision always answers "no" to.
 */
export const FACET_DISALLOW = [
  "/products?*&",
  "/products?*sort=",
  "/products?*series=",
  "/products?*form=",
  "/products?*availability=",
  "/products?*licence=",
  "/products?*min=",
  "/products?*max=",
  "/products?*q=",
  "/hardware?*&",
  "/hardware?*sort=",
  "/hardware?*series=",
  "/hardware?*form=",
  "/hardware?*brand=",
  "/hardware?*availability=",
  "/hardware?*licence=",
] as const;

/**
 * The URLs that only ever waste a crawl, blocked whatever else is on the page.
 *
 * Search Console (page indexing, 4 December) listed 256,912 URLs "excluded by
 * noindex", almost all of them `/buy?sku=…` and `/products?<filter>`. A
 * `noindex` is read only after the fetch, so it does not save the fetch.
 *
 * - **`/buy`** is the order form. It is `noindex`, needs a SKU and is reached
 *   from a "Buy now" button; there is one URL per SKU and nothing on it to rank.
 *   Written as `/buy$`, `/buy?` and `/buy/` rather than a bare `/buy` so a
 *   future page whose path merely starts with those letters is not caught.
 * - **`/products?`** — every filtered or paged view of the catalogue. Each one
 *   is `noindex` (see `generateMetadata` on the page), canonicalises to
 *   `/products`, and the products themselves are in the sitemap, so nothing is
 *   discovered only through a filtered view.
 * - **`?sku=`, `?brand=`, `?sort=`, `?page=`** on any path.
 *
 * Not blocked: `/products`, `/products/<slug>`, `/brands/<slug>`, `/_next/`,
 * the sitemap and the merchant feed, and the `/hardware?family=` landing pages.
 */
export const CRAWL_WASTE_DISALLOW = [
  "/buy$",
  "/buy?",
  "/buy/",
  "/products?",
  "/*?sku=",
  "/*?brand=",
  "/*?sort=",
  "/*?page=",
] as const;

/** Paths under a blocked prefix that a crawler is nevertheless welcome to fetch. */
export const CRAWL_ALLOW = ["/api/merchant-feed.xml"] as const;

/**
 * Whether a robots.txt `Disallow` pattern matches a path-and-query, using the
 * rules Google documents: a prefix match, `*` for any run of characters, and
 * `$` to anchor the end.
 */
export function robotsPatternMatches(pattern: string, target: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const source = body
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${source}${anchored ? "$" : ""}`).test(target);
}

/** Whether any of the facet rules asks a crawler to skip this URL. */
export function isFacetBlocked(target: string): boolean {
  return [...FACET_DISALLOW, ...CRAWL_WASTE_DISALLOW].some((pattern) =>
    robotsPatternMatches(pattern, target),
  );
}

/**
 * The `rel` for a link to a catalogue URL: "nofollow" when the URL is one robots.txt asks a
 * crawler to skip, so a menu or card that links to a filtered view does not hand a crawler a
 * link it has been told not to follow. Undefined for every other link.
 */
export function facetRel(href: string): "nofollow" | undefined {
  return isFacetBlocked(href) ? "nofollow" : undefined;
}

/**
 * The catalogue's filter parameters, and how many selected values a real visitor ever sends.
 *
 * A person narrows a listing by a brand, a category and perhaps a licence type: a handful of values.
 * On 23 December the site was swamped by requests from many addresses, with old browser strings, asking
 * for `/products` or `/hardware` with five to seven values chosen at once, in combinations no one clicks.
 * Each one runs the catalogue query, and a few hundred a minute left the app too busy to answer anyone.
 * robots.txt already asks crawlers to skip these and the pages are noindex; those requests ignore both.
 */
const FILTER_KEYS = new Set(["brand", "category", "series", "availability", "licence", "form"]);
export const MAX_FILTER_VALUES = 4;

/** Whether a listing request carries more filter values than a person would choose. */
export function isFilterFlood(pathname: string, params: URLSearchParams): boolean {
  if (pathname !== "/products" && pathname !== "/hardware") return false;
  let values = 0;
  for (const [key, value] of params) if (value && FILTER_KEYS.has(key)) values += 1;
  return values > MAX_FILTER_VALUES;
}
