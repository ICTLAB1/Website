import type { ContentMigration } from "./types";

/**
 * Autodesk catalogue prices raised by a further 25%, on the business's instruction of 22 December 2026.
 *
 * This is on top of the prices as they stand today, which already carry the 25% margin added to Autodesk's list price
 * (see `margin.ts`), so a price here goes from list x 1.25 to list x 1.5625. The business asked for "25% extra" on the
 * Autodesk products; this is the reading that was put to it before the change was merged.
 *
 * Every priced variant of every Autodesk product is multiplied by 1.25 and rounded to the whole rupee, the sale price
 * with it where one is set. A variant priced at zero (quoted on request) stays at zero. Each change leaves a row in the
 * price history, and a variant that already has the history row for this change is skipped, so running it twice, or
 * restoring a backup and running it again, cannot raise a price twice.
 */
const NOTE = "Autodesk prices raised by a further 25% (business instruction, 22 December 2026).";
const FACTOR = 1.25;

const raise = (minor: number): number => Math.round((minor / 100) * FACTOR) * 100;

export const autodeskPricePlus25: ContentMigration = {
  id: "2026-12-autodesk-price-plus-25",
  describe: "raise every Autodesk catalogue price by a further 25%",

  async apply(prisma) {
    const variants = await prisma.productVariant.findMany({
      where: { deletedAt: null, listPriceMinor: { gt: 0 }, product: { brand: { slug: "autodesk" } } },
      select: { id: true, listPriceMinor: true, salePriceMinor: true, gstRatePercent: true },
    });

    let changed = 0;
    let skipped = 0;
    for (const variant of variants) {
      const done = await prisma.price.findFirst({ where: { variantId: variant.id, note: NOTE }, select: { id: true } });
      if (done) {
        skipped += 1;
        continue;
      }
      const listPriceMinor = raise(variant.listPriceMinor);
      const salePriceMinor = variant.salePriceMinor && variant.salePriceMinor > 0 ? raise(variant.salePriceMinor) : variant.salePriceMinor;
      await prisma.productVariant.update({ where: { id: variant.id }, data: { listPriceMinor, salePriceMinor } });
      await prisma.price.create({
        data: { variantId: variant.id, listPriceMinor, salePriceMinor, gstRatePercent: variant.gstRatePercent, note: NOTE },
      });
      changed += 1;
    }
    return `${changed} Autodesk prices raised by 25%${skipped ? `; ${skipped} already done` : ""}`;
  },
};
