import "server-only";
import { cache } from "react";

import { tags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { cached } from "@/lib/queries/cached";
import { publicVariantWhere } from "@/lib/catalogue/audience";
import { effectivePriceMinor, formatMoney, gstAmountMinor } from "@/lib/money";
import { annualPriceText, isAnnualPerUser, seatUnit } from "@/lib/price-display";

/**
 * Prices in long-form copy, resolved from the catalogue when the page renders.
 *
 * A price lives in the product row and nowhere else — typing one into an
 * article is how an article goes on quoting last quarter's figure. So copy
 * carries `{{price:<slug>}}` (the annual price excluding GST) or
 * `{{gst:<slug>}}` (the same including GST), `{{month:<slug>}}` (the annual price excluding GST over twelve months),
 * `{{gstamt:<slug>}}` (the GST on one year), and this swaps in the live figure.
 *
 * A product with no price becomes "price on request": never an invented number,
 * never a blank.
 */
const TOKEN = /\{\{(price|gst|annual|month|gstamt):([a-z0-9-]+)\}\}/g;

export const NO_PRICE_TEXT = "price on request";

type Quote = { exGstMinor: number; gstRate: number; annual: boolean; unit: "user" | "seat" };

/** The lowest priced public variant per product slug — the figure a listing shows as "from". */
const loadQuoteEntries = cached(async (key: string): Promise<Array<[string, Quote]>> => {
  const slugs = key ? key.split(",") : [];
  const result = new Map<string, Quote>();
  if (slugs.length === 0) return [];
  const rows = await prisma.productVariant.findMany({
    where: { ...publicVariantWhere, product: { slug: { in: slugs }, status: "ACTIVE", deletedAt: null } },
    select: {
      listPriceMinor: true,
      salePriceMinor: true,
      gstRatePercent: true,
      termMonths: true,
      seats: true,
      name: true,
      product: { select: { slug: true, brand: { select: { slug: true } } } },
    },
  });
  for (const row of rows) {
    const price = effectivePriceMinor(row.listPriceMinor, row.salePriceMinor);
    if (price <= 0) continue;
    const current = result.get(row.product.slug);
    if (!current || price < current.exGstMinor) {
      result.set(row.product.slug, { exGstMinor: price, gstRate: row.gstRatePercent, annual: isAnnualPerUser(row), unit: seatUnit(row.product.brand.slug) });
    }
  }
  return [...result];
}, ["price-token-quotes"], [tags.catalogue]);

/** Per-render copy of the cached quotes, as the Map the callers expect (the cache persists JSON, which has no Map). */
const loadQuotes = cache(async (key: string): Promise<Map<string, Quote>> => new Map(await loadQuoteEntries(key)));

export function priceTokenSlugs(text: string): string[] {
  return [...new Set([...text.matchAll(TOKEN)].map((match) => match[2]!))];
}

/** Replaces every price token in `texts` with the live figure. Same order out as in. */
export async function resolvePriceTokens(texts: string[]): Promise<string[]> {
  const slugs = [...new Set(texts.flatMap(priceTokenSlugs))].sort();
  const quotes = await loadQuotes(slugs.join(","));
  return texts.map((text) => {
    // The first yearly price in a passage carries the full wording ("₹2,040 /user/year (≈ ₹170/month) + GST");
    // later ones in the same passage are the plain figure, so the basis is stated once, not after every plan.
    let annualSeen = 0;
    return text
      .replace(TOKEN, (_, kind: string, slug: string) => {
      const quote = quotes.get(slug);
      if (!quote) return NO_PRICE_TEXT;
      // `annual` is the one wording for a yearly per-user price. A figure that is not
      // an annual per-user price (a monthly-billed or one-time variant) gets no
      // monthly equivalent, only the price and "+ GST".
      if (kind === "annual") {
        if (annualSeen++ > 0) return formatMoney(quote.exGstMinor);
        return quote.annual ? annualPriceText(quote.exGstMinor, "INR", quote.unit) : `${formatMoney(quote.exGstMinor)} + GST`;
      }
      if (kind === "month") return formatMoney(Math.round(quote.exGstMinor / 12 / 100) * 100);
      if (kind === "gstamt") return formatMoney(gstAmountMinor(quote.exGstMinor, quote.gstRate));
      const minor = kind === "gst" ? quote.exGstMinor + gstAmountMinor(quote.exGstMinor, quote.gstRate) : quote.exGstMinor;
      return formatMoney(minor);
      })
      .replace(/ \+ GST/g, (match, offset: number, whole: string) =>
        // A passage that already says "excluding GST" does not also need "+ GST" after each price.
        /excluding (18% )?GST/i.test(whole) ? "" : match,
      );
  });
}

export async function resolvePriceToken(text: string): Promise<string> {
  return (await resolvePriceTokens([text]))[0]!;
}
