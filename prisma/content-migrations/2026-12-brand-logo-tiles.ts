import type { ContentMigration } from "./types";

/**
 * Sixteen priced products had no picture, so their cards and their Product markup had no image. Until a proper product
 * image is supplied, each takes its brand's logo on the same white tile the other products use. A product that already has
 * a picture is never touched, and a proper product image replaces these later by being set on the product.
 */
const TILES: Record<string, string[]> = {
  "/products/tiles/brand-logo-zoho.webp": [
    "zoho-desk",
    "zoho-mail",
    "zoho-projects",
    "zoho-crm",
    "zoho-workplace",
    "zoho-books",
    "zoho-one",
  ],
  "/products/tiles/brand-logo-dell.webp": ["dell-precision-workstation", "dell-powerstore-storage"],
  "/products/tiles/brand-logo-corel.webp": ["corel-paintshop-pro", "coreldraw-graphics-suite", "corel-wordperfect-office"],
  "/products/tiles/brand-logo-sketchup.webp": ["sketchup-pro", "sketchup-studio"],
  "/products/tiles/brand-logo-hpe.webp": ["hpe-msa-storage-array", "hpe-aruba-networking-switch"],
};

export const brandLogoTiles: ContentMigration = {
  id: "2026-12-brand-logo-tiles",
  describe: "brand-logo tiles for sixteen products that had no picture",

  async apply(prisma) {
    let set = 0;
    for (const [imageUrl, slugs] of Object.entries(TILES)) {
      const result = await prisma.product.updateMany({
        where: { slug: { in: slugs }, OR: [{ imageUrl: null }, { imageUrl: "" }] },
        data: { imageUrl },
      });
      set += result.count;
    }
    return `${set} product(s) given a brand-logo tile`;
  },
};
