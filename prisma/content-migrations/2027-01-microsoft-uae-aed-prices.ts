import type { ContentMigration } from "./types";
import { JAN27_PRICES } from "./microsoft-jan27-prices.generated";

/**
 * Sets the techzoid.ae (AED) prices of the Microsoft products from the owner's January 2027 price list.
 *
 * The owner's formula, stated as a rule for the UAE price list: the list's Unit SELL Price (rupees, excluding GST)
 * plus 18% GST, plus 15% on top, divided by 25 to give dirhams. Rounded to the nearest whole dirham, stored in fils
 * before UAE VAT (the price's own 5% VAT setting is left as it is).
 *
 *     AED = round( price x 1.18 x 1.15 / 25 )
 *
 * - Options are matched exactly as the rupee migration does (by SKU, else by product name to the product's one
 *   commercial, up-front, 12-month option). Nothing is added and nothing else on an option changes.
 * - An existing UAE price on a matched option is replaced and its sale price cleared; every change is written to the
 *   UAE price history. An option the list does not match keeps whatever UAE price it has.
 * - Safe to run twice: a second run finds every price already equal.
 */
export const GST_PERCENT = 18;
export const EXTRA_PERCENT = 15;
export const RUPEES_PER_DIRHAM = 25;

/** Paise of rupees to whole dirhams, in fils. */
export function aedFilsFromPaise(paise: number): number {
  const dirhams = (paise / 100) * (1 + GST_PERCENT / 100) * (1 + EXTRA_PERCENT / 100) / RUPEES_PER_DIRHAM;
  return Math.max(1, Math.round(dirhams)) * 100;
}

export const microsoftUaeAedPrices: ContentMigration = {
  id: "2027-01-microsoft-uae-aed-prices",
  describe: "set the techzoid.ae AED prices of the Microsoft products from the January 2027 price list",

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
          select: { id: true, sku: true, audience: true, termMonths: true, uaePrice: { select: { listFils: true, saleFils: true, vatPercent: true } } },
        },
      },
    });
    const bySku = new Map(products.flatMap((p) => p.variants.map((variant) => [variant.sku, variant] as const)));
    const byName = new Map(products.map((p) => [normal(p.name), p] as const));

    let changed = 0;
    let alreadyThere = 0;
    let notMatched = 0;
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

      const listFils = aedFilsFromPaise(listPriceMinor);
      const now = target.uaePrice;
      if (now && now.listFils === listFils && now.saleFils === null) {
        alreadyThere += 1;
        continue;
      }
      const vatPercent = now?.vatPercent ?? 5;
      await prisma.uaePrice.upsert({
        where: { variantId: target.id },
        create: { variantId: target.id, listFils, saleFils: null, vatPercent },
        update: { listFils, saleFils: null },
      });
      await prisma.uaePriceChange.create({
        data: { variantId: target.id, sku: target.sku, fromFils: now?.listFils ?? null, toFils: listFils, saleFils: null, vatPercent },
      });
      changed += 1;
    }

    return `${changed} Microsoft AED prices set for techzoid.ae (AED = price x 1.18 x 1.15 / 25); ${alreadyThere} already matched; ${notMatched} list rows had no matching option and were left alone`;
  },
};
