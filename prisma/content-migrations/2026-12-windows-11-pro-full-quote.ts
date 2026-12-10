import type { ContentMigration } from "./types";

/**
 * The Windows 11 Pro full licence is quoted on request.
 *
 * `2026-12-windows-11-pro-prices` looked for a list price of exactly ₹14,200, but the row holds a list price with
 * ₹14,200 as its sale price, so it was missed. This one goes by what the page shows: where the licence's price as
 * shown is still the upgrade's ₹14,200, both prices go back to none.
 */
export const windows11ProFullQuote: ContentMigration = {
  id: "2026-12-windows-11-pro-full-quote",
  describe: "the Windows 11 Pro full licence shows 'Price on request', not the upgrade's price",

  async apply(prisma) {
    const full = await prisma.productVariant.findUnique({
      where: { sku: "WIN11-PRO-FULL" },
      select: { id: true, listPriceMinor: true, salePriceMinor: true },
    });
    if (!full) return "no full-licence variant found";
    const shown = full.salePriceMinor && full.salePriceMinor > 0 ? full.salePriceMinor : full.listPriceMinor;
    if (shown !== 1_420_000) return `full licence price as shown is ${shown}, left alone`;
    await prisma.productVariant.update({ where: { id: full.id }, data: { listPriceMinor: 0, salePriceMinor: null } });
    return "full licence set to price on request";
  },
};
