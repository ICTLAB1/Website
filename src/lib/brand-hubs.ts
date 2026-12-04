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
  return HUBS[brandSlug] ?? `/brands/${brandSlug}`;
}
