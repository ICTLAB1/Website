import type { ContentMigration } from "./types";

/**
 * Adobe product pictures that were 13-40 px icons stretched to 370-730 px and looked blurred. They are
 * replaced by 800x800 tiles drawn at full size with the same colours and app letters. Only rows still
 * pointing at the old icon are touched, so an image an admin has set since is left alone.
 */
const SWAPS: Array<[string, string]> = [
  ["/products/adobe-acrobat-pro-teams.png", "/products/tiles/logo-adobe-acrobat-pro.webp"],
  ["/products/adobe-acrobat-standard-teams.png", "/products/tiles/adobe-acrobat-standard.webp"],
  ["/products/adobe-acrobat-studio.png", "/products/tiles/adobe-acrobat-studio.webp"],
  ["/products/adobe-after-effects-teams.png", "/products/tiles/adobe-after-effects.webp"],
  ["/products/adobe-ai-assistant-for-acrobat.png", "/products/tiles/adobe-ai-assistant-for-acrobat.webp"],
  ["/products/adobe-animate-teams.png", "/products/tiles/adobe-animate.webp"],
  ["/products/adobe-audition-teams.png", "/products/tiles/adobe-audition.webp"],
  ["/products/adobe-creative-cloud-all-apps-teams.png", "/products/tiles/logo-adobe-creative-cloud-teams.webp"],
  ["/products/adobe-creative-cloud-enterprise.png", "/products/tiles/logo-adobe-creative-cloud-teams.webp"],
  ["/products/adobe-creative-cloud-single-app-teams.png", "/products/tiles/logo-adobe-creative-cloud-teams.webp"],
  ["/products/adobe-dreamweaver-teams.png", "/products/tiles/adobe-dreamweaver.webp"],
  ["/products/adobe-express-teams.png", "/products/tiles/adobe-express.webp"],
  ["/products/adobe-firefly-premium.png", "/products/tiles/adobe-firefly-premium.webp"],
  ["/products/adobe-firefly-pro-plus.png", "/products/tiles/adobe-firefly-pro-plus.webp"],
  ["/products/adobe-firefly-pro.png", "/products/tiles/adobe-firefly-pro.webp"],
  ["/products/adobe-frame-io-for-teams.png", "/products/tiles/adobe-frame-io.webp"],
  ["/products/adobe-illustrator-teams.png", "/products/tiles/logo-adobe-illustrator.webp"],
  ["/products/adobe-incopy-teams.png", "/products/tiles/adobe-incopy.webp"],
  ["/products/adobe-indesign-teams.png", "/products/tiles/adobe-indesign.webp"],
  ["/products/adobe-lightroom-teams.png", "/products/tiles/adobe-lightroom.webp"],
  ["/products/adobe-photoshop-teams.png", "/products/tiles/logo-adobe-photoshop.webp"],
  ["/products/adobe-premiere-pro-teams.png", "/products/tiles/logo-adobe-premiere-pro.webp"],
  ["/products/adobe-stock-10-assets.png", "/products/tiles/adobe-stock-10-assets.webp"],
  ["/products/adobe-substance-3d-collection.png", "/products/tiles/adobe-substance-3d-collection.webp"],
];

export const adobeSharpTiles: ContentMigration = {
  id: "2026-12-adobe-sharp-tiles",
  describe: "sharp tiles for the Adobe products that had tiny stretched icons",

  async apply(prisma) {
    let n = 0;
    for (const [from, to] of SWAPS) {
      const r = await prisma.product.updateMany({ where: { imageUrl: from }, data: { imageUrl: to } });
      n += r.count;
    }
    return `${n} product image(s) replaced`;
  },
};
