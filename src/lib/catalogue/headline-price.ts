import { effectivePriceMinor } from "@/lib/money";

type PricedVariant = {
  listPriceMinor: number;
  salePriceMinor: number | null;
  termMonths: number | null;
  seats: number;
  isDefault?: boolean;
};

/**
 * The variant whose price is the product's headline "from" figure.
 *
 * Where a product's lead option is a one-year, single-user licence — Adobe's Level 1, Microsoft's annual per-user
 * plan — that option is the headline, not the cheapest band. Bigger quantity bands and the three-year commitment are
 * cheaper per user, and showing one of them as "from" advertised a price a single buyer cannot get. The cheaper bands
 * stay in the option table on the product page.
 *
 * Everything else (a perpetual licence, a monthly plan, a hardware build, a product with no default) keeps the rule
 * it always had: the lowest priced option.
 *
 * One function, used by the product page, its structured data, the meta description, cards, shelves, listings, the
 * merchant feed and price tokens in articles, so that they cannot show different "from" prices.
 */
export function headlineVariant<T extends PricedVariant>(variants: readonly T[]): T | undefined {
  const priced = variants.filter((variant) => effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) > 0);
  const lead = priced.find((variant) => variant.isDefault);
  if (lead && lead.termMonths === 12 && lead.seats <= 1) return lead;
  return priced.reduce<T | undefined>(
    (best, variant) =>
      !best ||
      effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) <
        effectivePriceMinor(best.listPriceMinor, best.salePriceMinor)
        ? variant
        : best,
    undefined,
  );
}

/** The headline price in minor units (effective, ex-GST), or null where nothing is priced. */
export function headlinePriceMinor(variants: readonly PricedVariant[]): number | null {
  const variant = headlineVariant(variants);
  return variant ? effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) : null;
}
