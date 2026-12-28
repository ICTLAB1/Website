import { isIndiaOnlyPath } from "@/lib/region";
import { withoutHardware } from "@/lib/catalogue/uae-hardware";
import { isUae } from "@/lib/region-server";
import { withRegionPrices } from "@/lib/queries/region-prices";
import "server-only";
import { prisma } from "@/lib/db";
import { getLiveBrandSlugs } from "@/lib/queries/live-brands";
import { publicVariantWhere } from "@/lib/catalogue/audience";
import { brandPagePath } from "@/lib/brand-hubs";

/**
 * Site-wide search across products, brands, services and articles.
 *
 * Matching uses parameterised Prisma `contains` filters against indexed
 * columns; the query string is never concatenated into SQL.
 *
 * `contains` emits `LIKE '%term%'`, which no B-tree can serve. `Product` and
 * `Faq` therefore carry trigram (GIN) indexes — see the
 * `20260821070000_search_trigram_index` migration for the measurements. Brands
 * and services are bounded by the business and are left to scan.
 */

export type SearchResult = {
  type: "product" | "brand" | "service" | "article" | "faq";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
};

/** Strips characters that add nothing to matching and caps the length. */
export function normaliseQuery(raw: string | null | undefined): string {
  return (raw ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.+#-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

async function searchProductsRaw(term: string, limit = 8) {
  if (!term) return [];
  return prisma.product.findMany({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      // `searchText` already folds in every SKU (see src/lib/search-text.ts),
      // so this single indexed predicate covers SKU lookups too. There used to
      // be a second `variants.some.sku` clause beside it; it joined to
      // `ProductVariant` and could not use the trigram index, and checking all
      // 75 SKUs in the catalogue found it returned nothing the haystack missed.
      searchText: { contains: term },
    },
    select: {
      slug: true,
      name: true,
      shortDescription: true,
      popularity: true,
      formFactor: true,
      category: { select: { slug: true } },
      brand: { select: { name: true } },
      variants: {
        where: publicVariantWhere,
        orderBy: [{ isDefault: "desc" }],
        take: 1,
        select: { sku: true, listPriceMinor: true, salePriceMinor: true, currency: true },
      },
    },
    orderBy: [{ popularity: "desc" }, { name: "asc" }],
    take: limit,
  });
}

async function searchAllRaw(term: string): Promise<{
  products: SearchResult[];
  brands: SearchResult[];
  services: SearchResult[];
  articles: SearchResult[];
  faqs: SearchResult[];
  total: number;
}> {
  if (!term) {
    return { products: [], brands: [], services: [], articles: [], faqs: [], total: 0 };
  }

  const [products, brands, services, articles, faqs] = await Promise.all([
    searchProducts(term, 12),
    prisma.brand.findMany({
      where: {
        deletedAt: null,
        OR: [{ name: { contains: term, mode: "insensitive" } }, { summary: { contains: term, mode: "insensitive" } }],
      },
      select: { slug: true, name: true, tagline: true },
      take: 30,
    }),
    prisma.service.findMany({
      where: {
        published: true,
        deletedAt: null,
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { summary: { contains: term, mode: "insensitive" } },
          { category: { contains: term, mode: "insensitive" } },
        ],
      },
      select: { slug: true, name: true, summary: true, category: true },
      take: 8,
    }),
    prisma.blogPost.findMany({
      where: {
        status: "PUBLISHED",
        deletedAt: null,
        OR: [
          { title: { contains: term, mode: "insensitive" } },
          { excerpt: { contains: term, mode: "insensitive" } },
          { category: { contains: term, mode: "insensitive" } },
          { tags: { has: term } },
        ],
      },
      select: { slug: true, title: true, excerpt: true, category: true },
      orderBy: { publishedAt: "desc" },
      take: 8,
    }),
    prisma.faq.findMany({
      where: {
        OR: [
          { question: { contains: term, mode: "insensitive" } },
          { answer: { contains: term, mode: "insensitive" } },
        ],
      },
      select: {
        question: true,
        answer: true,
        topic: true,
        product: { select: { slug: true } },
        brand: { select: { slug: true } },
        service: { select: { slug: true } },
      },
      take: 6,
    }),
  ]);

  const productResults: SearchResult[] = products.map((product) => ({
    type: "product",
    title: product.name,
    subtitle: product.shortDescription,
    href: `/products/${product.slug}`,
    badge: product.brand.name,
  }));

  // Brands without a catalogue or hub page have no page (404): leave them out.
  const live = new Set(await getLiveBrandSlugs());
  const brandResults: SearchResult[] = brands.filter((brand) => live.has(brand.slug)).slice(0, 6).map((brand) => ({
    type: "brand",
    title: brand.name,
    subtitle: brand.tagline ?? "",
    href: brandPagePath(brand.slug),
    badge: "Brand",
  }));

  const serviceResults: SearchResult[] = services.map((service) => ({
    type: "service",
    title: service.name,
    subtitle: service.summary,
    href: `/services/${service.slug}`,
    badge: service.category,
  }));

  const articleResults: SearchResult[] = articles.map((post) => ({
    type: "article",
    title: post.title,
    subtitle: post.excerpt,
    href: `/blog/${post.slug}`,
    badge: post.category,
  }));

  const faqResults: SearchResult[] = faqs.map((faq) => ({
    type: "faq",
    title: faq.question,
    subtitle: faq.answer.slice(0, 160),
    href: faq.product
      ? `/products/${faq.product.slug}#faq`
      : faq.brand && live.has(faq.brand.slug)
        ? `${brandPagePath(faq.brand.slug)}#faq`
        : faq.service
          ? `/services/${faq.service.slug}#faq`
          : "/support",
    badge: "FAQ",
  }));

  return {
    products: productResults,
    brands: brandResults,
    services: serviceResults,
    articles: articleResults,
    faqs: faqResults,
    total:
      productResults.length +
      brandResults.length +
      serviceResults.length +
      articleResults.length +
      faqResults.length,
  };
}

/* On the UAE site no price leaves these queries; see `region-prices`. */
const searchProductsPriced = withRegionPrices(searchProductsRaw);
export const searchProducts = async (term: string, limit = 8) => {
  // The UAE site does not sell hardware: ask for more, drop it, and trim back to what was asked for.
  if (!(await isUae())) return searchProductsPriced(term, limit);
  const rows = await searchProductsPriced(term, limit * 4);
  return withoutHardware(rows).slice(0, limit);
};
const searchAllPriced = withRegionPrices(searchAllRaw);

/** Search results as the site being served shows them: nothing about India, GST or rupee prices on the UAE site. */
export async function searchAll(term: string): ReturnType<typeof searchAllRaw> {
  const results = await searchAllPriced(term);
  if (!(await isUae())) return results;
  const keep = (result: SearchResult) =>
    !/GST|₹|\bINR\b|\bIndia\b|\bIndian\b|\bDelhi\b|\bGeM\b/i.test(`${result.title} ${result.subtitle ?? ""}`) &&
    !isIndiaOnlyPath(result.href.split("#")[0] ?? "");
  const articles = results.articles.filter((result) => keep(result));
  const faqs = results.faqs.filter((result) => keep(result));
  const services = results.services.filter((result) => keep(result));
  const brands = results.brands.filter((result) => keep(result));
  return {
    ...results,
    articles,
    faqs,
    services,
    brands,
    total: results.products.length + brands.length + services.length + articles.length + faqs.length,
  };
}
