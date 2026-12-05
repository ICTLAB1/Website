import type { ContentMigration } from "./types";

/**
 * Product logos supplied by the business for six Microsoft product families, set over the
 * generic tile from `2026-12-product-tiles`.
 *
 * These are Microsoft, Adobe and Autodesk product marks, not TechZoid artwork. Each is
 * shown only on its own brand's products, as the business supplied it; whether their use is covered by the
 * business's Microsoft partner terms is for the business to confirm.
 */
const LOGOS: Record<string, string[]> = {
  "microsoft-365-business-standard": ["microsoft-365-business-standard"],
  "logo-microsoft-365-e3": ["microsoft-365-e3"],
  "logo-microsoft-365-e5": ["microsoft-365-e5"],
  "microsoft-365-business-premium": ["microsoft-365-business-premium"],
  "microsoft-365-business-basic": ["microsoft-365-business-basic"],
  "windows-11-pro": ["windows-11-pro-upgrade"],
  "power-bi": ["power-bi-pro", "power-bi-premium-per-user"],
  "windows-server-2025": [
    "windows-server-2025-datacenter",
    "windows-server-2025-essentials",
    "windows-server-2025-standard",
    "windows-server-cal-device",
    "windows-server-cal-user",
    "windows-server-rds-cal-device",
    "windows-server-rds-cal-user",
  ],
  "logo-adobe-acrobat-pro": ["adobe-acrobat-pro-teams"],
  "logo-adobe-creative-cloud-teams": ["adobe-creative-cloud-all-apps-teams"],
  "logo-adobe-photoshop": ["adobe-photoshop-teams"],
  "logo-adobe-illustrator": ["adobe-illustrator-teams"],
  "logo-adobe-premiere-pro": ["adobe-premiere-pro-teams"],
  "adobe-indesign": ["adobe-indesign-teams"],
  autocad: ["autocad"],
  revit: ["revit"],
  "autodesk-fusion": ["fusion-360", "autodesk-fusion-for-design", "autodesk-fusion-for-manufacturing", "autodesk-fusion-contributor"],
  "autodesk-aec-collection": ["aec-collection"],
  "autodesk-maya": ["maya"],
  "sql-server": ["sql-server-2022-device-cal", "sql-server-2022-enterprise", "sql-server-2022-standard", "sql-server-2022-user-cal"],
};

export const suppliedProductLogos: ContentMigration = {
  id: "2026-12-supplied-product-logos",
  describe: "use the supplied Microsoft logos on their products",

  async apply(prisma) {
    let set = 0;
    const missing: string[] = [];
    for (const [file, slugs] of Object.entries(LOGOS)) {
      for (const slug of slugs) {
        const result = await prisma.product.updateMany({ where: { slug }, data: { imageUrl: `/products/tiles/${file}.webp` } });
        if (result.count === 0) missing.push(slug);
        set += result.count;
      }
    }
    return `set ${set} product logos${missing.length > 0 ? `, ${missing.length} not found (${missing.join(", ")})` : ""}`;
  },
};
