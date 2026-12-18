import type { ContentMigration } from "./types";
import { UNIT_SELL_PRODUCTS } from "./microsoft-unit-sell-list.generated";

/**
 * Moves the prices of Microsoft products already on the site to the owner's supplied price file.
 *
 * Follows `2026-12-microsoft-unit-sell-list`, which listed the products that were missing. The owner then
 * asked for the products already on the site to carry the file's "Unit Sell Price" too, as it stands,
 * excluding GST, with no margin. Several of these prices go down.
 *
 * What it will and will not touch:
 *
 * - A file row is matched to an existing licence option by SKU, or failing that by product name within the
 *   Microsoft brand, taking that product's one live annual commercial option. Anything that does not match
 *   exactly one option is left alone and counted.
 * - Only the list price is set. A stored sale price on that option is cleared so the file's price is the one
 *   shown. Names, copy, terms and every other field stay as they are.
 * - A file row with no storable price (listed "On quote") never overwrites an existing price.
 *
 * Safe to run twice: a second run finds every price already equal and changes nothing.
 */
export const microsoftUnitSellPrices: ContentMigration = {
  id: "2026-12-microsoft-unit-sell-prices",
  describe: "set existing Microsoft prices to the supplied price file",

  async apply(prisma) {
    const brand = await prisma.brand.findUnique({ where: { slug: "microsoft" }, select: { id: true } });
    if (!brand) return "no Microsoft brand record";

    const normal = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const products = await prisma.product.findMany({
      where: { brandId: brand.id, deletedAt: null },
      select: {
        slug: true,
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

    for (const item of UNIT_SELL_PRODUCTS) {
      const row = item.variants[0];
      if (!row || row.listPriceMinor <= 0) continue;

      let target = bySku.get(row.sku);
      if (!target) {
        const product = byName.get(normal(item.name));
        const annual = product?.variants.filter((v) => v.audience === "COMMERCIAL" && v.termMonths === 12) ?? [];
        if (annual.length === 1) target = annual[0];
      }
      if (!target) {
        notMatched += 1;
        continue;
      }

      if (target.listPriceMinor === row.listPriceMinor && target.salePriceMinor === null) {
        alreadyThere += 1;
        continue;
      }
      if (target.salePriceMinor !== null) saleCleared += 1;
      await prisma.productVariant.update({
        where: { id: target.id },
        data: { listPriceMinor: row.listPriceMinor, salePriceMinor: null },
      });
      changed += 1;
    }

    return `${changed} Microsoft prices set to the supplied file (${saleCleared} sale prices cleared); ${alreadyThere} already matched; ${notMatched} file rows had no single matching option and were left alone`;
  },
};
