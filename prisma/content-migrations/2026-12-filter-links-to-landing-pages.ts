import type { ContentMigration } from "./types";

/*
 * A migration does not import from `src/` (see `2026-10-adobe-withdraw-imported`): the container ships these files
 * without the app's path aliases, so an `@/` import stops the entrypoint. The rule below is therefore a copy of
 * `src/lib/catalogue/clean-links.ts`, and `tests/clean-links.test.ts` fails if the two drift apart.
 */

/** Brands with a written hub page even when they have no product listed. Mirrors the keys of `BRAND_GUIDES`. */
export const BRANDS_WITH_HUB = [
  "acer", "acronis", "cisco", "dell", "fortinet", "google-workspace", "hp", "kaspersky", "lenovo", "sonicwall", "sophos",
];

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
  "infrastructure-hardware": "/hardware",
  networking: "/hardware",
  storage: "/hardware",
  workstations: "/hardware",
  servers: "/hardware?family=servers",
};

const FILTER_LINK = /\/products\?[^\s"'()<>\]#\\]*/g;

function cleanHref(query: string, brandHasPage: (slug: string) => boolean): string {
  const params = new URLSearchParams(query.replace(/&amp;/g, "&"));
  const brands = params.getAll("brand");
  const categories = params.getAll("category");
  if (brands.length === 1 && brandHasPage(brands[0]!)) return `/brands/${brands[0]}`;
  if (brands.length === 0 && categories.length === 1) return CATEGORY_LANDING[categories[0]!] ?? "/products";
  return "/products";
}

function rewriteCatalogueLinks(text: string, brandHasPage: (slug: string) => boolean): { text: string; count: number } {
  let count = 0;
  const out = text.replace(FILTER_LINK, (match) => {
    count += 1;
    return cleanHref(match.slice("/products?".length), brandHasPage);
  });
  return { text: out, count };
}

/**
 * Stored links to filtered catalogue views, replaced by the pages that cover the same ground.
 *
 * Search Console reported about 257,000 `/products?brand=…&category=…&sort=…` addresses as crawled. They are found
 * through links the site itself prints, and the ones kept in the database are the main menu and the page copy. This
 * rewrites them with the same rule the code uses (`lib/catalogue/clean-links`): a brand with a page goes to
 * `/brands/<slug>`, a category with a landing page goes there, anything else goes to the plain `/products`.
 *
 * Covered: the navigation, banners, page sections and breadcrumbs, articles, FAQ answers, services, industries, and
 * brand and category descriptions. Not covered, on purpose: products, prices and their notes, which are business
 * records rather than copy. A value is changed only where it holds such a link, so an edit made in the admin panel
 * that has no filtered link in it is never touched, and running this twice changes nothing the second time.
 */
export const filterLinksToLandingPages: ContentMigration = {
  id: "2026-12-filter-links-to-landing-pages",
  describe: "replace stored links to filtered /products views with landing pages",

  async apply(prisma) {
    const brandRows = await prisma.brand.findMany({
      where: {
        deletedAt: null,
        OR: [{ products: { some: { status: "ACTIVE", deletedAt: null } } }, { slug: { in: BRANDS_WITH_HUB } }],
      },
      select: { slug: true },
    });
    const withPage = new Set(brandRows.map((row) => row.slug));
    const hasPage = (slug: string) => withPage.has(slug);

    const done: Record<string, number> = {};
    const note = (what: string, count: number) => {
      if (count > 0) done[what] = (done[what] ?? 0) + count;
    };
    const text = (value: string | null): string | null => {
      if (value === null) return null;
      const result = rewriteCatalogueLinks(value, hasPage);
      return result.count > 0 ? result.text : null;
    };
    const json = (value: unknown): unknown => {
      const result = rewriteCatalogueLinks(JSON.stringify(value), hasPage);
      return result.count > 0 ? JSON.parse(result.text) : undefined;
    };

    for (const row of await prisma.navigationItem.findMany({ where: { href: { contains: "/products?" } }, select: { id: true, href: true } })) {
      const next = text(row.href);
      if (next !== null) {
        await prisma.navigationItem.update({ where: { id: row.id }, data: { href: next } });
        note("menu links", 1);
      }
    }
    for (const row of await prisma.banner.findMany({ where: { href: { contains: "/products?" } }, select: { id: true, href: true } })) {
      const next = text(row.href);
      if (next !== null) {
        await prisma.banner.update({ where: { id: row.id }, data: { href: next } });
        note("banners", 1);
      }
    }
    for (const row of await prisma.pageSection.findMany({ select: { id: true, data: true } })) {
      const next = json(row.data);
      if (next !== undefined) {
        await prisma.pageSection.update({ where: { id: row.id }, data: { data: next as never } });
        note("page sections", 1);
      }
    }
    for (const row of await prisma.page.findMany({ select: { id: true, breadcrumb: true, description: true } })) {
      const crumbs = json(row.breadcrumb);
      const description = text(row.description);
      if (crumbs !== undefined || description !== null) {
        await prisma.page.update({
          where: { id: row.id },
          data: { ...(crumbs !== undefined ? { breadcrumb: crumbs as never } : {}), ...(description !== null ? { description } : {}) },
        });
        note("pages", 1);
      }
    }
    for (const row of await prisma.blogPost.findMany({ select: { id: true, excerpt: true, body: true } })) {
      const excerpt = text(row.excerpt);
      const body = text(row.body);
      if (excerpt !== null || body !== null) {
        await prisma.blogPost.update({
          where: { id: row.id },
          data: { ...(excerpt !== null ? { excerpt } : {}), ...(body !== null ? { body } : {}) },
        });
        note("articles", 1);
      }
    }
    for (const row of await prisma.faq.findMany({ where: { answer: { contains: "/products?" } }, select: { id: true, answer: true } })) {
      const answer = text(row.answer);
      if (answer !== null) {
        await prisma.faq.update({ where: { id: row.id }, data: { answer } });
        note("FAQ answers", 1);
      }
    }
    for (const row of await prisma.service.findMany({ select: { id: true, summary: true, problem: true, solution: true, process: true } })) {
      const summary = text(row.summary);
      const problem = text(row.problem);
      const solution = text(row.solution);
      const process = json(row.process);
      if (summary !== null || problem !== null || solution !== null || process !== undefined) {
        await prisma.service.update({
          where: { id: row.id },
          data: {
            ...(summary !== null ? { summary } : {}),
            ...(problem !== null ? { problem } : {}),
            ...(solution !== null ? { solution } : {}),
            ...(process !== undefined ? { process: process as never } : {}),
          },
        });
        note("services", 1);
      }
    }
    for (const row of await prisma.industry.findMany({ select: { id: true, summary: true, description: true } })) {
      const summary = text(row.summary);
      const description = text(row.description);
      if (summary !== null || description !== null) {
        await prisma.industry.update({
          where: { id: row.id },
          data: { ...(summary !== null ? { summary } : {}), ...(description !== null ? { description } : {}) },
        });
        note("industries", 1);
      }
    }
    for (const row of await prisma.brand.findMany({ select: { id: true, summary: true, description: true } })) {
      const summary = text(row.summary);
      const description = text(row.description);
      if (summary !== null || description !== null) {
        await prisma.brand.update({
          where: { id: row.id },
          data: { ...(summary !== null ? { summary } : {}), ...(description !== null ? { description } : {}) },
        });
        note("brands", 1);
      }
    }
    for (const row of await prisma.category.findMany({ select: { id: true, summary: true, description: true } })) {
      const summary = text(row.summary);
      const description = text(row.description);
      if (summary !== null || description !== null) {
        await prisma.category.update({
          where: { id: row.id },
          data: { ...(summary !== null ? { summary } : {}), ...(description !== null ? { description } : {}) },
        });
        note("categories", 1);
      }
    }

    const parts = Object.entries(done).map(([what, count]) => `${count} ${what}`);
    return parts.length ? `filtered links replaced in ${parts.join(", ")}` : "no stored links to filtered views";
  },
};
