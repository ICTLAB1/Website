import type { ContentMigration } from "./types";

/**
 * The Seqrite logo supplied by the business, on the Seqrite product page and the Quick Heal brand
 * (Seqrite is Quick Heal's enterprise range, as the logo itself says). Set over the generic tile.
 */
export const seqriteLogo: ContentMigration = {
  id: "2026-12-seqrite-logo",
  describe: "the supplied Seqrite logo on the Seqrite product and the Quick Heal brand",

  async apply(prisma) {
    const brand = await prisma.brand.updateMany({ where: { slug: "quick-heal" }, data: { logoUrl: "/brands/seqrite.png" } });
    const products = await prisma.product.updateMany({
      where: { slug: "seqrite-endpoint-security" },
      data: { imageUrl: "/products/tiles/seqrite.webp" },
    });
    return `${brand.count} brand and ${products.count} product logo(s) set`;
  },
};
