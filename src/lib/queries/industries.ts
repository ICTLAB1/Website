import "server-only";
import { prisma } from "@/lib/db";
import { cached } from "@/lib/queries/cached";
import { tags } from "@/lib/cache";
import { UAE_HARDWARE_BRAND_SLUGS, UAE_HARDWARE_CATEGORY_SLUGS } from "@/lib/catalogue/uae-hardware";
import { isUae } from "@/lib/region-server";
import { isIndiaOnlyPath } from "@/lib/region";
import { uaeDeep } from "@/lib/uae-wording";

const industrySelect = {
  slug: true,
  name: true,
  summary: true,
  icon: true,
  solutions: true,
} as const;

const industryPageSelect = {
  ...industrySelect,
  description: true,
  brandSlugs: true,
  serviceSlugs: true,
  categorySlugs: true,
} as const;

/** Every published sector, in display order. */
const publishedIndustriesAll = cached(
  async () =>
    prisma.industry.findMany({
      where: { published: true, deletedAt: null },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: industrySelect,
    }),
  ["published-industries"],
  [tags.industries],
);

/**
 * One sector by slug, with the long copy the detail page needs.
 *
 * Unpublished and archived rows return null rather than rendering, so a sector
 * taken down disappears from its own URL as well as from the grid — the
 * alternative is a page that nothing links to and Google still holds.
 */
const industryBySlugAll = (slug: string) =>
  cached(
    async () =>
      prisma.industry.findFirst({
        where: { slug, published: true, deletedAt: null },
        select: industryPageSelect,
      }),
    ["industry", slug],
    [tags.industries],
  )();

/**
 * The sectors as the site being served shows them. The UAE site does not sell hardware, so the hardware
 * wording is taken out of the sector copy (see `uaeText`) and hardware brands and categories are not
 * offered on a sector page.
 */
export async function publishedIndustries() {
  const rows = await publishedIndustriesAll();
  return (await isUae()) ? uaeDeep(rows).filter((row) => !isIndiaOnlyPath(`/industries/${row.slug}`)) : rows;
}

export async function industryBySlug(slug: string) {
  const row = await industryBySlugAll(slug);
  if (!row || !(await isUae())) return row;
  // A sector that exists only for Indian buyers (government and PSU buying) is not served on the UAE site.
  if (isIndiaOnlyPath(`/industries/${row.slug}`)) return null;
  const clean = uaeDeep(row);
  return {
    ...clean,
    brandSlugs: clean.brandSlugs.filter((brand) => !(UAE_HARDWARE_BRAND_SLUGS as readonly string[]).includes(brand)),
    categorySlugs: clean.categorySlugs.filter((category) => !(UAE_HARDWARE_CATEGORY_SLUGS as readonly string[]).includes(category)),
  };
}
