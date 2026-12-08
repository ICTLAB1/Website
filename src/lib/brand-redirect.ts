import { BRAND_GUIDES } from "@/lib/content/guides";

/**
 * `/products?brand=autodesk` → `/brands/autodesk`.
 *
 * Search Console found tens of thousands of `/products?brand=…` addresses. Each
 * is a near-copy of a page that already exists at a clean URL, so a crawler that
 * arrives on one is sent to the real page, with a 301, instead of being left to
 * index a copy.
 *
 * Three conditions, each there for a reason:
 *
 * - **`brand` is the only parameter, and it holds one plain slug.** A view with
 *   a category, a sort or a second brand is not what `/brands/<slug>` shows, so
 *   it is left alone (robots.txt and `noindex` already deal with those).
 * - **The brand page exists.** Brands that are "source on request" have no page
 *   (it 404s), so a redirect there would swap one dead end for another; the
 *   catalogue view stays, with its canonical pointing at `/products`.
 * - **The request does not come from this site.** The catalogue's own brand
 *   filter links to `/products?brand=x`; a visitor ticking a brand box must stay
 *   on the filtered listing, not be thrown onto the brand page. A crawler or an
 *   external link has no same-origin referrer, which is who this is for.
 */
export function brandSlugToRedirect(
  pathname: string,
  searchParams: URLSearchParams,
): string | null {
  if (pathname !== "/products") return null;
  const keys = [...searchParams.keys()];
  if (keys.length !== 1 || keys[0] !== "brand") return null;
  const all = searchParams.getAll("brand");
  if (all.length !== 1) return null;
  const slug = all[0]!.trim().toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 64
    ? slug
    : null;
}

/** True when the request was made by this site's own pages (a filter click), not by a crawler or a link. */
export function isSameSiteNavigation(
  headers: Headers,
  host: string | null,
): boolean {
  if (headers.get("rsc")) return true;
  const site = headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "same-site") return true;
  const referer = headers.get("referer");
  if (referer && host) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

let liveBrands: { at: number; slugs: Set<string> } | null = null;
const TTL_MS = 5 * 60 * 1000;

/**
 * Whether `/brands/<slug>` is a real page: the same rule as `getLiveBrandSlugs`
 * (a published product, or a written hub). Read straight from the database and
 * remembered for five minutes, because the request proxy runs outside the data
 * cache and this only runs for the rare `/products?brand=` request.
 */
export async function brandPageExists(slug: string): Promise<boolean> {
  const now = Date.now();
  if (!liveBrands || now - liveBrands.at > TTL_MS) {
    const { prisma } = await import("@/lib/db");
    const rows = await prisma.brand.findMany({
      where: {
        deletedAt: null,
        OR: [
          { products: { some: { status: "ACTIVE", deletedAt: null } } },
          { slug: { in: Object.keys(BRAND_GUIDES) } },
        ],
      },
      select: { slug: true },
    });
    liveBrands = { at: now, slugs: new Set(rows.map((row) => row.slug)) };
  }
  return liveBrands.slugs.has(slug);
}
