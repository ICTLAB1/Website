import { brandPagePath } from "@/lib/brand-hubs";

/**
 * Where an internal link to a filtered catalogue view should point instead.
 *
 * `/products?category=storage` and its thousands of siblings are views of one listing. Search Console reported about
 * 257,000 of them as crawled, found through the links the site itself printed. A link to one is replaced by the
 * landing page that already covers the same ground, or by the plain `/products` when none does. The filters stay
 * available to a visitor inside the catalogue; they just stop being addresses the rest of the site advertises.
 *
 * The table below is deliberately conservative. A category appears only where a page that is genuinely about it
 * exists; the rest go to `/products` rather than to a page that is merely nearby.
 */
export const CATEGORY_LANDING: Record<string, string> = {
  "engineering-cad": "/cad-software",
  "cad-drafting": "/cad-software",
  "bim-collections": "/bim-software",
  "design-creative": "/adobe",
  "single-creative-apps": "/adobe",
  "creative-suites": "/adobe-creative-cloud",
  "productivity-collaboration": "/microsoft-365",
  "microsoft-365-plans": "/microsoft-365",
  "office-suites": "/microsoft-office",
  "security-endpoint": "/antivirus-endpoint-security",
  "endpoint-protection": "/antivirus-endpoint-security",
  "backup-recovery": "/backup-software",
  "server-os": "/windows-server",
  "database-servers": "/sql-server",
  // Hardware categories: the hardware catalogue is where these live.
  "infrastructure-hardware": "/hardware",
  networking: "/hardware",
  storage: "/hardware",
  workstations: "/hardware",
  servers: "/hardware?family=servers",
};

const FILTER_LINK = /\/products\?[^\s"'()<>\]#\\]*/g;

/** The clean destination for the query string of a `/products?…` link. */
export function cleanCatalogueHref(query: string, brandHasPage: (slug: string) => boolean): string {
  const params = new URLSearchParams(query.replace(/&amp;/g, "&"));
  const brands = params.getAll("brand");
  const categories = params.getAll("category");
  if (brands.length === 1 && brandHasPage(brands[0]!)) return brandPagePath(brands[0]!);
  if (brands.length === 0 && categories.length === 1) return CATEGORY_LANDING[categories[0]!] ?? "/products";
  return "/products";
}

/**
 * Rewrites every `/products?…` link inside a piece of text — a Markdown link, an HTML `href`, or a string in JSON.
 * The text around a link is untouched, and text with none comes back unchanged.
 */
export function rewriteCatalogueLinks(
  text: string,
  brandHasPage: (slug: string) => boolean,
): { text: string; count: number } {
  let count = 0;
  const out = text.replace(FILTER_LINK, (match) => {
    count += 1;
    return cleanCatalogueHref(match.slice("/products?".length), brandHasPage);
  });
  return { text: out, count };
}
