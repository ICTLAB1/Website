import type { ContentMigration } from "./types";

/**
 * A tile for each Microsoft, Adobe and Autodesk product that had none of its own.
 *
 * These are TechZoid's own product-labelled tiles (brand name and product name as text, a
 * generic monogram), supplied by the business. They are not publisher artwork and are not
 * presented as such. Official icons, where the business obtains them from the publishers'
 * partner channels, replace a tile by overwriting its file or setting `imageUrl`.
 *
 * Only a product with no image, or one showing a brand-wide placeholder shared by many
 * products, is changed. A product-specific image already on the record (the Adobe icons) is
 * left alone, as is anything an administrator set.
 */
const SLUGS = [
  "dynamics-365-business-central-essentials",
  "dynamics-365-business-central-premium",
  "dynamics-365-customer-service-enterprise",
  "dynamics-365-customer-service-professional",
  "dynamics-365-field-service",
  "dynamics-365-finance",
  "dynamics-365-project-operations",
  "dynamics-365-sales-enterprise",
  "dynamics-365-sales-professional",
  "dynamics-365-supply-chain-management",
  "exchange-online-plan-1",
  "exchange-online-plan-2",
  "microsoft-365-apps-for-business",
  "microsoft-365-apps-for-enterprise",
  "microsoft-365-business-basic",
  "microsoft-365-business-premium",
  "microsoft-365-business-premium-with-copilot",
  "microsoft-365-business-standard",
  "microsoft-365-business-standard-with-copilot",
  "microsoft-365-copilot",
  "microsoft-365-e3",
  "microsoft-365-e5",
  "microsoft-365-e7",
  "microsoft-365-f3",
  "microsoft-365-family",
  "microsoft-365-personal",
  "azure-consumption-commitment",
  "microsoft-copilot-studio",
  "microsoft-defender-for-business",
  "microsoft-defender-for-endpoint-plan-1",
  "microsoft-defender-for-endpoint-plan-2",
  "microsoft-defender-for-office-365-plan-1",
  "microsoft-defender-for-office-365-plan-2",
  "microsoft-entra-id-p1",
  "microsoft-entra-id-p2",
  "microsoft-intune-plan-1",
  "microsoft-office-home-and-business-2024",
  "microsoft-office-home-2024",
  "microsoft-office-ltsc-professional-plus-2024",
  "microsoft-office-ltsc-standard-2024",
  "onedrive-for-business-plan-1",
  "onedrive-for-business-plan-2",
  "power-apps-premium",
  "power-automate-premium",
  "power-bi-premium-per-user",
  "power-bi-pro",
  "microsoft-project-plan-1",
  "microsoft-project-plan-3",
  "microsoft-project-plan-5",
  "microsoft-project-professional-2024",
  "microsoft-project-standard-2024",
  "microsoft-teams-audio-conferencing",
  "microsoft-teams-essentials",
  "microsoft-teams-phone-standard",
  "microsoft-teams-premium",
  "microsoft-teams-rooms-pro",
  "visio-plan-1",
  "visio-plan-2",
  "microsoft-visio-professional-2024",
  "microsoft-visio-standard-2024",
  "office-365-e1",
  "office-365-e3",
  "office-365-e5",
  "office-365-f3",
  "sql-server-2022-device-cal",
  "sql-server-2022-enterprise",
  "sql-server-2022-standard",
  "sql-server-2022-user-cal",
  "sharepoint-online-plan-1",
  "sharepoint-online-plan-2",
  "visual-studio-enterprise",
  "visual-studio-professional",
  "windows-11-enterprise-e3",
  "windows-11-enterprise-e5",
  "windows-11-pro-upgrade",
  "windows-365-business",
  "windows-365-enterprise",
  "windows-server-2025-datacenter",
  "windows-server-cal-device",
  "windows-server-2025-essentials",
  "windows-server-rds-cal-device",
  "windows-server-rds-cal-user",
  "windows-server-2025-standard",
  "windows-server-cal-user",
  "autocad",
  "autocad-lt",
  "autocad-revit-lt-suite",
  "autocad-web",
  "3ds-max",
  "aec-collection",
  "autodesk-advance-steel",
  "autodesk-alias-concept",
  "autodesk-arnold",
  "autodesk-civil-3d",
  "autodesk-construction-cloud",
  "autodesk-flame",
  "autodesk-flex",
  "autodesk-flow-production-tracking",
  "autodesk-flow-studio",
  "autodesk-forma-building-design",
  "autodesk-forma-site-design",
  "autodesk-forma-for-buildings",
  "fusion-360",
  "autodesk-fusion-contributor",
  "autodesk-fusion-manage",
  "autodesk-fusion-for-design",
  "autodesk-fusion-for-manufacturing",
  "autodesk-infraworks",
  "autodesk-inventor",
  "maya",
  "autodesk-media-entertainment-collection",
  "autodesk-navisworks-simulate",
  "autodesk-platform-services",
  "autodesk-product-design-manufacturing-collection",
  "autodesk-recap-pro",
  "revit",
  "autodesk-revit-lt",
];

/** Brand-wide pictures that stand in for a product-specific one. */
const PLACEHOLDERS = new Set(["/brands/autodesk.svg", "/products/microsoft.png", "/products/microsoft-365.png"]);

export const productTiles: ContentMigration = {
  id: "2026-12-product-tiles",
  describe: "give Microsoft, Adobe and Autodesk products their own tile",

  async apply(prisma) {
    let set = 0;
    const missing: string[] = [];
    for (const slug of SLUGS) {
      const product = await prisma.product.findUnique({ where: { slug }, select: { id: true, imageUrl: true } });
      if (!product) {
        missing.push(slug);
        continue;
      }
      if (product.imageUrl && !PLACEHOLDERS.has(product.imageUrl)) continue;
      await prisma.product.update({ where: { id: product.id }, data: { imageUrl: `/products/tiles/${slug}.webp` } });
      set += 1;
    }
    if (set === 0 && missing.length === 0) return "every product already has its own image; nothing changed";
    const parts = [`set ${set} product tile${set === 1 ? "" : "s"}`];
    if (missing.length > 0) parts.push(`${missing.length} not found`);
    return parts.join(", ");
  },
};
