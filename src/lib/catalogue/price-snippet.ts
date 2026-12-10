import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import { effectivePriceMinor, formatMoney } from "@/lib/money";
import { isAnnualPerUser } from "@/lib/price-display";

/**
 * The meta description of a product page, with the catalogue price in it.
 *
 * "<Product> price in India: ₹X /user/year + 18% GST. Genuine licence from an authorised partner, GST
 * invoice, India support. Get a quote from TechZoid." (For a brand with no partner designation on the site, "from an authorised partner" is left out.) The price is the cheapest public variant, the same
 * rule the page itself uses, and a product with no listed price says "quote on request" instead.
 * Kept under 155 characters: the optional parts are dropped, last first, until it fits.
 */
export const SNIPPET_MAX = 154;

type SnippetProduct = {
  name: string;
  variants: { listPriceMinor: number; salePriceMinor: number | null; gstRatePercent: number; termMonths: number | null; seats: number; name: string }[];
} & Parameters<typeof isQuoteOnly>[0];

/** "₹1,07,000 /user/year + 18% GST", or "quote on request": the catalogue price as the snippet words it. */
export function priceLabel(product: SnippetProduct): string {
  const best = isQuoteOnly(product)
    ? undefined
    : product.variants
        .map((variant) => ({ variant, price: effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) }))
        .filter((entry) => entry.price > 0)
        .sort((a, b) => a.price - b.price)[0];
  return best
    ? `${formatMoney(best.price)}${isAnnualPerUser(best.variant) ? " /user/year" : ""} + ${best.variant.gstRatePercent}% GST`
    : "quote on request";
}

export function priceSnippet(product: SnippetProduct, displayName: string, kind: "software" | "hardware", partner: boolean): string {
  const best = isQuoteOnly(product)
    ? undefined
    : product.variants
        .map((variant) => ({ variant, price: effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) }))
        .filter((entry) => entry.price > 0)
        .sort((a, b) => a.price - b.price)[0];

  const price = best
    ? `${formatMoney(best.price)}${isAnnualPerUser(best.variant) ? " /user/year" : ""} + ${best.variant.gstRatePercent}% GST`
    : "quote on request";
  const lead = `${displayName} price in India: ${price}.`;
  const thing = kind === "hardware" ? "product" : "licence";
  // "Authorised partner" only for a brand whose partner designation the site currently states.
  const tries = [
    ...(partner
      ? [
          `${lead} Genuine ${thing} from an authorised partner, GST invoice, India support. Get a quote from TechZoid.`,
          `${lead} Genuine ${thing} from an authorised partner, GST invoice. Get a quote from TechZoid.`,
          `${lead} Genuine ${thing} from an authorised partner. Get a quote from TechZoid.`,
        ]
      : []),
    `${lead} Genuine ${thing}, GST invoice, India support. Get a quote from TechZoid.`,
    `${lead} Genuine ${thing}, GST invoice. Get a quote from TechZoid.`,
    `${lead} GST invoice. Get a quote from TechZoid.`,
  ];
  return tries.find((text) => text.length <= SNIPPET_MAX) ?? tries[tries.length - 1]!;
}
