import type { ContentMigration } from "./types";

/**
 * Two prices, as the business set them (excluding 18% GST, per user per year):
 *
 * - AutoCAD LT: ₹30,000
 * - Adobe Acrobat Pro for Teams: ₹24,156
 *
 * Each is written to the variant's list price with no sale price, and to the append-only price trail with a note, the
 * same way the price-list migrations do. A variant already at its figure is left alone, so a second run changes
 * nothing. Pages, descriptions and titles read the price from the catalogue, so they follow.
 */
export const PRICE_CHANGES = [
  { sku: "ADSK-ACADLT-1Y", name: "AutoCAD LT", listPriceMinor: 30_000_00 },
  { sku: "ADB-ACR-PRO-TEAM-A1", name: "Adobe Acrobat Pro for Teams", listPriceMinor: 24_156_00 },
] as const;

const NOTE = "Set by the business, December 2026: annual price excluding GST.";

export const ltAndAcrobatPrices: ContentMigration = {
  id: "2026-12-lt-and-acrobat-prices",
  describe: "AutoCAD LT annual price to ₹30,000 and Acrobat Pro for Teams annual price to ₹24,156, excluding GST",

  async apply(prisma) {
    const notes: string[] = [];
    for (const change of PRICE_CHANGES) {
      const variant = await prisma.productVariant.findUnique({
        where: { sku: change.sku },
        select: { id: true, listPriceMinor: true, salePriceMinor: true, deletedAt: true },
      });
      if (!variant || variant.deletedAt) {
        notes.push(`${change.name}: variant ${change.sku} not found`);
        continue;
      }
      if (variant.listPriceMinor === change.listPriceMinor && variant.salePriceMinor === null) {
        notes.push(`${change.name}: already set`);
        continue;
      }
      await prisma.productVariant.update({
        where: { id: variant.id },
        data: { listPriceMinor: change.listPriceMinor, salePriceMinor: null },
      });
      await prisma.price.create({
        data: { variantId: variant.id, listPriceMinor: change.listPriceMinor, gstRatePercent: 18, note: NOTE },
      });
      notes.push(`${change.name}: ${variant.listPriceMinor / 100} → ${change.listPriceMinor / 100}`);
    }
    return notes.join("; ");
  },
};
