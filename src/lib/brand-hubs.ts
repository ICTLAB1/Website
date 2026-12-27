/**
 * Where a brand's reseller hub lives. Microsoft, Adobe and Autodesk each have a written
 * hub page, which is what internal links should point at for "<brand> reseller in India"
 * wording; every other brand uses its ordinary brand page.
 */
const HUBS: Record<string, string> = {
  microsoft: "/microsoft",
  adobe: "/adobe",
  autodesk: "/autodesk",
};

export function brandHubPath(brandSlug: string): string {
  return HUBS[brandSlug] ?? SINGLE_PRODUCT_BRAND_PAGES[brandSlug] ?? `/brands/${brandSlug}`;
}

/**
 * Brands whose page was withdrawn because they sell one product and the brand page said nothing the product page
 * does not. `next.config.ts` still redirects the old URL for inbound links; internal links use `brandPagePath` so a
 * visitor and a crawler go straight to the product instead of through a redirect.
 */
export const SINGLE_PRODUCT_BRAND_PAGES: Record<string, string> = {
  minitab: "/products/minitab",
  wondershare: "/products/wondershare-filmora",
  nitro: "/products/nitro-pdf-pro",
};

/** The page an internal link to a brand should use: the product for a single-product brand, otherwise `/brands/<slug>`. */
export function brandPagePath(brandSlug: string): string {
  return SINGLE_PRODUCT_BRAND_PAGES[brandSlug] ?? `/brands/${brandSlug}`;
}
