import type { ContentMigration } from "./types";

/**
 * The Google Workspace logo supplied by the business, on the brand and on its four plan pages.
 *
 * This is a Google mark, not TechZoid artwork, shown only on Google Workspace's own brand and products
 * as supplied. The brand logo is set unconditionally because the business supplied this file for exactly
 * this purpose; the product images are set over the generic tile.
 */
const PRODUCTS = [
  "google-workspace-business-starter",
  "google-workspace-business-standard",
  "google-workspace-business-plus",
  "google-workspace-enterprise",
];

export const googleWorkspaceLogo: ContentMigration = {
  id: "2026-12-google-workspace-logo",
  describe: "the supplied Google Workspace logo on the brand and its plan products",

  async apply(prisma) {
    const brand = await prisma.brand.updateMany({ where: { slug: "google-workspace" }, data: { logoUrl: "/brands/google-workspace.png" } });
    const products = await prisma.product.updateMany({ where: { slug: { in: PRODUCTS } }, data: { imageUrl: "/products/tiles/google-workspace.webp" } });
    return `${brand.count} brand and ${products.count} product logo(s) set`;
  },
};
