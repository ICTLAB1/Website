import { isHeldBackFromSearch } from "@/lib/content/index-readiness";
import { LOCAL_PAGES_UPDATED, LOCAL_PAGE_ROUTES } from "@/lib/content/local-pages";
import { BRAND_GUIDES, GUIDES_UPDATED, GUIDE_ROUTES, PRODUCT_GUIDES } from "@/lib/content/guides";
import type { MetadataRoute } from "next";
import { UAE_ONLY_LEGAL_PATHS } from "@/lib/content/uae-legal";
import { hreflangFor, uaePathFor } from "@/lib/hreflang";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { PRICE_PAGES, PRICE_PAGES_UPDATED } from "@/lib/content/price-pages";
import { COMPARISONS, COMPARISONS_UPDATED } from "@/lib/content/comparisons";
import { publishedCaseStudies } from "@/lib/queries/trust";
import { UAE_ORIGIN, isIndiaOnlyPath, isIndiaPost, isIndiaToolPath } from "@/lib/region";
import { getRegion } from "@/lib/region-server";
import { isHardwareProduct } from "@/lib/catalogue/uae-hardware";
import { tags } from "@/lib/cache";
import { publishedClientLogos } from "@/lib/queries/client-logos";
import { safeClientLogo } from "@/lib/client-logo";
import { cached } from "@/lib/queries/cached";
import { getNavigationPaths } from "@/lib/queries/navigation";
import { getPublishedPageSlugs, getUnservedPageSlugs } from "@/lib/queries/pages";

/**
 * Sitemap.
 *
 * Only indexable pages appear. Account, admin, enquiry, search and
 * authentication routes are excluded because they carry a noindex directive -
 * listing them would ask crawlers to fetch pages we have told them to ignore.
 *
 * Rendered on request rather than at build. Two reasons, and the second is the
 * one that matters:
 *
 *  - a build has no database. An image is built before the database it will
 *    talk to exists, so a sitemap generated at build time cannot be built into
 *    an image at all.
 *  - a sitemap baked at build is a sitemap that does not know about the page an
 *    administrator published this morning. Every row below comes from a query
 *    cached under the same tags as the rest of the site, so publishing a page
 *    updates the sitemap in the same instant it updates the page.
 */
export const dynamic = "force-dynamic";

const EXCLUDED = new Set(["/search", "/enquiry", "/track-order"]);

/** Pages that now redirect permanently (see `redirects()` in next.config.ts): a redirect does not belong in a sitemap. */
const REDIRECTED = new Set([
  "/microsoft-365/business-standard",
  "/microsoft-365/business-premium",
  "/brands/minitab",
  "/brands/wondershare",
  "/brands/nitro",
  "/products/sophos-apx-series-access-points",
]);

/** The catalogue rows the sitemap needs, cached under the tags that own them. */
const getSitemapRows = cached(
  async () => {
    const [products, brands, services, posts, industries] = await Promise.all([
      prisma.product.findMany({
        where: { status: "ACTIVE", deletedAt: null },
        select: { slug: true, updatedAt: true, featured: true, formFactor: true, category: { select: { slug: true } } },
      }),
      /*
       * Only brands with something behind them.
       *
       * Thirty-four of the sixty-four brand rows have no products: they exist
       * so the site can say "we source Oracle, tell us what you need", which is
       * a true and useful offer and a perfectly good page to land on from a
       * link. It is not a page to ask Google to index. Thirty-four indexable
       * pages titled with somebody else's trademark, each admitting in its own
       * body copy that there is no catalogue behind it, is a thin-content
       * pattern at a scale that drags the quality signal for the pages that are
       * good — and it is a trademark exposure besides.
       *
       * So they stay on the site, stay linked from /brands, and stay out of the
       * sitemap. `generateMetadata` on the brand route marks the same pages
       * noindex from the same condition, and the day a brand gets its first
       * product both reverse themselves with no further action.
       */
      prisma.brand.findMany({
        where: {
          deletedAt: null,
          // A brand with a written hub page is indexable even before it has a catalogue.
          OR: [
            { products: { some: { status: "ACTIVE", deletedAt: null } } },
            { slug: { in: Object.keys(BRAND_GUIDES) } },
          ],
        },
        select: { slug: true, updatedAt: true },
      }),
      prisma.service.findMany({
        where: { published: true, deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
      prisma.blogPost.findMany({
        where: { status: "PUBLISHED", deletedAt: null },
        select: { slug: true, title: true, updatedAt: true, publishedAt: true },
      }),
      prisma.industry.findMany({
        where: { published: true, deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
    ]);
    return { products, brands, services, posts, industries };
  },
  ["sitemap-rows"],
  [tags.catalogue, tags.brands, tags.services, tags.posts, tags.industries],
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // One sitemap per host. The UAE site lists its own addresses on techzoid.ae and none that exist only for India.
  const region = await getRegion();
  const base = region === "AE" ? UAE_ORIGIN : appUrl();

  const [rows, cmsPages, navPaths, unservedPages] = await Promise.all([
    getSitemapRows(),
    getPublishedPageSlugs(),
    getNavigationPaths(),
    getUnservedPageSlugs(),
  ]);
  const { products, brands, services, posts, industries } = rows;

  /**
   * Keyed by URL so a page listed twice is published once.
   *
   * Most CMS pages are also linked from the navigation, so the two sources
   * overlap heavily. A sitemap that names the same page twice — and, for the
   * home page, once with a trailing slash and once without — asks a crawler to
   * treat one page as two. Later writers win on `lastModified` and
   * `changeFrequency`; `priority` keeps the highest claim from either source.
   */
  const bySitemapUrl = new Map<string, MetadataRoute.Sitemap[number]>();
  const hardwareProductPaths = new Set<string>();

  const add = (entry: MetadataRoute.Sitemap[number]) => {
    let path = entry.url.slice(base.length) || "/";
    // The /ae pages moved to techzoid.ae and redirect there for good: a redirect does not belong in the Indian sitemap.
    if (region !== "AE" && (path === "/ae" || path.startsWith("/ae/"))) return;
    if (region === "AE") {
      if (isIndiaOnlyPath(path) || isIndiaToolPath(path)) return;
      // The UAE copy under /ae is served without the prefix on the UAE site.
      if (path === "/ae" || path.startsWith("/ae/")) {
        path = uaePathFor(path);
        entry = { ...entry, url: path === "/" ? base : `${base}${path}` };
      }
    }
    const existing = bySitemapUrl.get(entry.url);
    if (REDIRECTED.has(path)) return;
    const languages = hardwareProductPaths.has(path) ? undefined : hreflangFor(path);
    bySitemapUrl.set(entry.url, {
      ...entry,
      ...(languages ? { alternates: { languages } } : {}),
      priority: Math.max(entry.priority ?? 0, existing?.priority ?? 0),
    });
  };

  /** One canonical form per page: absolute, no trailing slash except the root. */
  const canonical = (path: string) => `${base}${path === "/" || path === "" ? "" : path}`;

  // A menu link outlives the page it points at: unpublishing a page leaves the
  // navigation entry alone. Listing it here would advertise a 404.
  const unserved = new Set(unservedPages.map((slug) => `/${slug}`));

  const hasClientLogos = (await publishedClientLogos()).some((logo) => safeClientLogo(logo.logoUrl));

  /*
   * No `lastModified` here. These were all stamped with the moment the sitemap was
   * requested, which is a claim that every one of them changed today, every day.
   * Google learns to ignore a `lastmod` that is never true, and then ignores the
   * true ones too. A page below that has a real date (a CMS page, a product, a
   * post) gets it from the loop that knows it; the listing pages get theirs from
   * the newest item they list, at the end of this function; the rest say nothing,
   * which is honest.
   */
  for (const route of navPaths) {
    if (EXCLUDED.has(route) || unserved.has(route)) continue;
    if (route === "/clients" && !hasClientLogos) continue;
    add({
      url: canonical(route),
      changeFrequency: route === "/" ? "daily" : "weekly",
      priority: route === "/" ? 1 : route === "/products" ? 0.9 : 0.7,
    });
  }

  // CMS pages carry a real `updatedAt`, so the sitemap can report when a page
  // actually changed instead of claiming every page changed on every build.
  // Written after the navigation so that date wins where both list a page.
  for (const page of cmsPages) {
    add({
      url: canonical(`/${page.slug}`),
      lastModified: page.updatedAt,
      changeFrequency: "monthly",
      // Brand overview pages sit one level above their product pages.
      priority: page.slug === "" ? 1 : page.slug.includes("/") ? 0.7 : 0.8,
    });
  }

  // The international landing page for overseas buyers and resellers (/global). It is a route file,
  // not a CMS page or a menu entry, so it has to be named here. No `lastModified`: nothing records one.
  add({ url: canonical("/global"), changeFrequency: "monthly", priority: 0.8 });
  add({ url: canonical("/global/office-ltsc-2024"), changeFrequency: "monthly", priority: 0.7 });

  // The ZoidFlow CRM page is a route file, not a CMS page, so it is named here.
  add({ url: canonical("/crm"), changeFrequency: "monthly", priority: 0.8 });

  // The Microsoft 365 price list is a route file, not a CMS page or a menu entry.
  add({ url: canonical("/microsoft-365-price-list"), changeFrequency: "weekly", priority: 0.8 });

  // The three "reseller in India" pages are route files, so they are named here.
  for (const route of ["/autodesk-reseller-india", "/microsoft-365-partner-india", "/google-workspace-reseller-india"]) {
    add({ url: canonical(route), lastModified: new Date("2026-12-08"), changeFrequency: "monthly", priority: 0.8 });
  }

  // The "price in India" pages are route files, so they are named here.
  for (const route of Object.keys(PRICE_PAGES)) {
    add({ url: canonical(`/${route}`), lastModified: new Date(PRICE_PAGES_UPDATED), changeFrequency: "weekly", priority: 0.8 });
  }

  // Proof and comparison pages, Indian site only. /case-studies is listed only while a study is published.
  if (region !== "AE") {
    add({ url: canonical("/genuine-licences"), changeFrequency: "yearly", priority: 0.5 });
    for (const slug of Object.keys(COMPARISONS)) {
      add({ url: canonical(`/compare/${slug}`), lastModified: new Date(COMPARISONS_UPDATED), changeFrequency: "weekly", priority: 0.7 });
    }
    if ((await publishedCaseStudies()).length > 0) add({ url: canonical("/case-studies"), changeFrequency: "monthly", priority: 0.6 });
  }

  // Policy pages that exist only on the UAE site.
  if (region === "AE") {
    for (const route of UAE_ONLY_LEGAL_PATHS) add({ url: `${base}${route}`, changeFrequency: "yearly", priority: 0.3 });
  }

  // The Delhi / NCR pages, with the date they were last revised.
  for (const route of LOCAL_PAGE_ROUTES) {
    add({ url: canonical(route), lastModified: new Date(LOCAL_PAGES_UPDATED), changeFrequency: "monthly", priority: 0.7 });
  }

  // The buying guides: category pages and the price list, with the date they were last revised.
  for (const route of GUIDE_ROUTES) {
    add({
      url: canonical(route),
      lastModified: new Date(GUIDES_UPDATED),
      changeFrequency: "weekly",
      priority: route === "/price-list" ? 0.7 : 0.8,
    });
  }

  // /clients exists only while at least one customer logo is published.
  if (hasClientLogos) {
    add({ url: canonical("/clients"), lastModified: new Date(GUIDES_UPDATED), changeFrequency: "monthly", priority: 0.6 });
  }

  for (const product of products) {
    // Pages asked not to be indexed do not belong in the sitemap (see index-readiness.ts).
    if (isHeldBackFromSearch(product.slug)) continue;
    // Hardware is not sold on the UAE site: it is not listed there, and the Indian listing names no UAE twin.
    const hardware = isHardwareProduct(product);
    if (hardware && region === "AE") continue;
    if (hardware) hardwareProductPaths.add(`/products/${product.slug}`);
    add({
      url: `${base}/products/${product.slug}`,
      // A product with a written guide was revised on the guide's date at the earliest.
      lastModified: PRODUCT_GUIDES[product.slug]
        ? new Date(Math.max(product.updatedAt.getTime(), new Date(GUIDES_UPDATED).getTime()))
        : product.updatedAt,
      changeFrequency: "weekly",
      priority: product.featured ? 0.8 : 0.7,
    });
  }

  for (const brand of brands) {
    add({
      url: `${base}/brands/${brand.slug}`,
      lastModified: BRAND_GUIDES[brand.slug]
        ? new Date(Math.max(brand.updatedAt.getTime(), new Date(GUIDES_UPDATED).getTime()))
        : brand.updatedAt,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  /*
   * The sector index, then each sector.
   *
   * The index is a route file rather than a CMS page, so it is not in the
   * `pages` loop above and has to be added here or it is absent from the
   * sitemap while sixteen pages link out of it.
   */
  add({
    url: `${base}/industries`,
    changeFrequency: "monthly",
    priority: 0.8,
  });

  for (const industry of industries) {
    add({
      url: `${base}/industries/${industry.slug}`,
      lastModified: industry.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const service of services) {
    add({
      url: `${base}/services/${service.slug}`,
      lastModified: service.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const post of posts) {
    // A post about India (its title or address says so, or it is about GST or GeM) is not on the UAE site.
    if (region === "AE" && isIndiaPost(post)) continue;
    add({
      url: `${base}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "yearly",
      priority: 0.6,
    });
  }

  /*
   * No open roles here any more. Jobs live in the HR portal, and `/careers/<role>`
   * redirects to `/careers` (see `next.config.ts`); a redirecting URL has no
   * place in a sitemap. `/careers` itself is listed with the other static pages.
   */

  /**
   * A listing page changes when the newest thing it lists does.
   * Only for listings that are in the sitemap already; this never adds a URL.
   */
  const newest = (dates: Date[]) =>
    dates.length ? new Date(Math.max(...dates.map((date) => date.getTime()))) : undefined;
  const dateListing = (path: string, date: Date | undefined) => {
    const entry = bySitemapUrl.get(canonical(path));
    if (entry && date) entry.lastModified = date;
  };
  dateListing("/products", newest(products.map((product) => product.updatedAt)));
  dateListing("/brands", newest(brands.map((brand) => brand.updatedAt)));
  dateListing("/services", newest(services.map((service) => service.updatedAt)));
  dateListing("/blog", newest(posts.map((post) => post.updatedAt)));

  return [...bySitemapUrl.values()];
}
