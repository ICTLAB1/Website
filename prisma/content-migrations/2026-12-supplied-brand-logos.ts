import type { ContentMigration } from "./types";

/**
 * Logos supplied by the business (8 December 2026) for four brands that had none and showed their name as
 * text on the stopgap product tiles: Corel, HPE, Sophos and SonicWall. They are the publishers' own marks,
 * trimmed of their blank margin and resized; Sophos's pale background panel was removed so it sits on a
 * white card. Set only while a brand has no logo, so one an administrator chose is never replaced.
 */
const LOGOS: Record<string, string> = {
  corel: "/brands/corel.png",
  hpe: "/brands/hpe.png",
  sophos: "/brands/sophos.png",
  sonicwall: "/brands/sonicwall.png",
};

export const suppliedBrandLogos: ContentMigration = {
  id: "2026-12-supplied-brand-logos",
  describe: "logos for Corel, HPE, Sophos and SonicWall",

  async apply(prisma) {
    let set = 0;
    for (const [slug, logoUrl] of Object.entries(LOGOS)) {
      const result = await prisma.brand.updateMany({ where: { slug, OR: [{ logoUrl: null }, { logoUrl: "" }] }, data: { logoUrl } });
      set += result.count;
    }
    return set > 0 ? `${set} brand logo(s) set` : "nothing to change";
  },
};
