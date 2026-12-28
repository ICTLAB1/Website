import { prisma } from "@/lib/db";
import { tags } from "@/lib/cache";
import { BRAND_GUIDES } from "@/lib/content/guides";
import { cached } from "@/lib/queries/cached";
import { NOT_HARDWARE } from "@/lib/catalogue/uae-hardware";
import { isIndiaOnlyPath } from "@/lib/region";
import { isUae } from "@/lib/region-server";

/**
 * Brands that have a page worth visiting: a published product, or a written hub page.
 *
 * Every other brand row exists so the site can say "we can source it, ask us". A page for such a
 * brand has nothing to say, so it returns 404 and nothing links to it: a page that is
 * noindexed but still linked keeps being crawled, which is the cost this avoids. The day a
 * brand gets its first product it becomes live and every link to it reappears with no edit.
 */
const getLiveBrandSlugsAll = cached(
  async (): Promise<string[]> => {
    const rows = await prisma.brand.findMany({
      where: {
        deletedAt: null,
        OR: [{ products: { some: { status: "ACTIVE", deletedAt: null } } }, { slug: { in: Object.keys(BRAND_GUIDES) } }],
      },
      select: { slug: true },
    });
    return rows.map((row) => row.slug);
  },
  ["live-brand-slugs-v1"],
  [tags.catalogue, tags.brands],
);

/** Brands whose every product is hardware: HP, Dell, HPE, Cisco, Fortinet and the like. */
const getHardwareOnlyBrandSlugs = cached(
  async (): Promise<string[]> => {
    const [all, soft] = await Promise.all([
      prisma.brand.findMany({
        where: { deletedAt: null, products: { some: { status: "ACTIVE", deletedAt: null } } },
        select: { slug: true },
      }),
      prisma.brand.findMany({
        where: { deletedAt: null, products: { some: { status: "ACTIVE", deletedAt: null, ...NOT_HARDWARE } } },
        select: { slug: true },
      }),
    ]);
    const keep = new Set(soft.map((row) => row.slug));
    return all.map((row) => row.slug).filter((slug) => !keep.has(slug));
  },
  ["hardware-only-brand-slugs-v1"],
  [tags.catalogue, tags.brands],
);

/**
 * The brands that have a page, for the site being served. The UAE site does not sell hardware, so a brand
 * that sells only hardware has no page there and nothing links to it.
 */
export async function getLiveBrandSlugs(): Promise<string[]> {
  const live = await getLiveBrandSlugsAll();
  if (!(await isUae())) return live;
  const hardwareOnly = new Set(await getHardwareOnlyBrandSlugs());
  return live.filter((slug) => !hardwareOnly.has(slug) && !isIndiaOnlyPath(`/brands/${slug}`));
}
