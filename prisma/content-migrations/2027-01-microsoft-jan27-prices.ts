import type { ContentMigration } from "./types";
import { JAN27_PRICES } from "./microsoft-jan27-prices.generated";

/**
 * Moves the prices of the Microsoft products already on the site to the owner's January 2027 channel price list.
 *
 * Same rules as the December file (`2026-12-microsoft-unit-sell-prices`): the price is the list's "Unit SELL Price"
 * exactly as it stands, excluding GST, with no margin added. The old price is replaced, and any sale price stored on
 * that option is cleared so the new list price is the only one shown.
 *
 * - A list row is matched to a licence option by SKU; failing that, by product name to that product's one live
 *   commercial, up-front, 12-month option. A row that matches no option is left alone and counted: this adds no products.
 * - Nothing else on the option changes: names, copy, terms and every other field stay as they are.
 * - Safe to run twice: a second run finds every price already equal and changes nothing.
 */
export const microsoftJan27Prices: ContentMigration = {
  id: "2027-01-microsoft-jan27-prices",
  describe: "set existing Microsoft prices to the January 2027 price list and clear the old prices",

  async apply(prisma) {
    const brand = await prisma.brand.findUnique({ where: { slug: "microsoft" }, select: { id: true } });
    if (!brand) return "no Microsoft brand record";

    const normal = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const products = await prisma.product.findMany({
      where: { brandId: brand.id, deletedAt: null },
      select: {
        name: true,
        variants: {
          where: { deletedAt: null },
          select: { id: true, sku: true, audience: true, termMonths: true, listPriceMinor: true, salePriceMinor: true },
        },
      },
    });
    const bySku = new Map(products.flatMap((p) => p.variants.map((variant) => [variant.sku, variant] as const)));
    const byName = new Map(products.map((p) => [normal(p.name), p] as const));

    let changed = 0;
    let alreadyThere = 0;
    let notMatched = 0;
    let saleCleared = 0;
    const done = new Set<string>();

    for (const [sku, name, audience, termMonths, billedMonthly, listPriceMinor] of JAN27_PRICES) {
      if (listPriceMinor <= 0) continue;

      let target = bySku.get(sku);
      if (!target && audience === "COMMERCIAL" && termMonths === 12 && billedMonthly === 0) {
        const annual = byName.get(normal(name))?.variants.filter((v) => v.audience === "COMMERCIAL" && v.termMonths === 12) ?? [];
        if (annual.length === 1) target = annual[0];
      }
      if (!target || done.has(target.id)) {
        if (!target) notMatched += 1;
        continue;
      }
      done.add(target.id);

      if (target.listPriceMinor === listPriceMinor && target.salePriceMinor === null) {
        alreadyThere += 1;
        continue;
      }
      if (target.salePriceMinor !== null) saleCleared += 1;
      await prisma.productVariant.update({
        where: { id: target.id },
        data: { listPriceMinor, salePriceMinor: null },
      });
      changed += 1;
    }

    return `${changed} Microsoft prices set to the January 2027 list (${saleCleared} sale prices cleared); ${alreadyThere} already matched; ${notMatched} list rows had no matching option and were left alone`;
  },
};
