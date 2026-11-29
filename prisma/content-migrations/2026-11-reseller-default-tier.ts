import type { ContentMigration } from "./types";

/**
 * One starting pricing tier for the reseller portal.
 *
 * A reseller with no tier cannot be approved, so there has to be something to
 * choose. It is created at 0%, which is the catalogue price, so nothing is
 * discounted until a person decides what a tier is worth. Rename it and set the
 * real percentage in Admin, Resellers. Created only while there are no tiers at
 * all, so deleting or renaming it later never brings it back.
 */
export const resellerDefaultTier: ContentMigration = {
  id: "2026-11-reseller-default-tier",
  describe: "creates one reseller pricing tier at 0% if none exists",
  async apply(prisma) {
    if ((await prisma.resellerTier.count()) > 0) return "tiers already exist; left alone";
    await prisma.resellerTier.create({ data: { name: "Standard", discountBps: 0, displayOrder: 0 } });
    return "created the Standard tier at 0%";
  },
};
