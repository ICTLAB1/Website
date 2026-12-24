import "server-only";
import { headlineVariant } from "@/lib/catalogue/headline-price";
import { cache } from "react";

import { tags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { cached } from "@/lib/queries/cached";
import { publicVariantWhere } from "@/lib/catalogue/audience";
import { effectivePriceMinor, formatMoney, gstAmountMinor } from "@/lib/money";
import { convertInclusive, type DisplayCurrency, type ExchangeRates } from "@/lib/currency";
import { getDisplayCurrency } from "@/lib/display-currency";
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

/** The headline priced public variant per product slug — the figure a listing shows as "from". */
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
      isDefault: true,
      name: true,
      product: { select: { slug: true, brand: { select: { slug: true } } } },
    },
  });
  const bySlug = new Map<string, typeof rows>();
  for (const row of rows) bySlug.set(row.product.slug, [...(bySlug.get(row.product.slug) ?? []), row]);
  for (const [slug, variants] of bySlug) {
    // The headline option (see `headlineVariant`): the same one the product page and its cards show.
    const lead = headlineVariant(variants);
    if (!lead) continue;
    result.set(slug, {
      exGstMinor: effectivePriceMinor(lead.listPriceMinor, lead.salePriceMinor),
      gstRate: lead.gstRatePercent,
      annual: isAnnualPerUser(lead),
      unit: seatUnit(lead.product.brand.slug),
    });
  }
  return [...result];
}, ["price-token-quotes"], [tags.catalogue]);

/** Per-render copy of the cached quotes, as the Map the callers expect (the cache persists JSON, which has no Map). */
const loadQuotes = cache(async (key: string): Promise<Map<string, Quote>> => new Map(await loadQuoteEntries(key)));

export function priceTokenSlugs(text: string): string[] {
  return [...new Set([...text.matchAll(TOKEN)].map((match) => match[2]!))];
}

type Foreign = { currency: Exclude<DisplayCurrency, "INR">; rates: ExchangeRates };

/**
 * The visitor's currency, when it is not rupees. Outside a request (a test, a build) there is no cookie to read, and
 * the answer is rupees.
 */
async function foreignCurrency(): Promise<Foreign | null> {
  try {
    const { currency, rates } = await getDisplayCurrency();
    return currency === "INR" ? null : { currency, rates };
  } catch {
    return null;
  }
}

const AMOUNT = String.raw`\{\{(?:price|gst|annual):[a-z0-9-]+\}\}`;
const TAX_WORDS = String.raw`(?:excluding|excl\.?|including|incl\.?|with|plus|\+)\s+(?:\d+%\s+)?GST`;

/**
 * Prose written for rupees, rewritten for another currency.
 *
 * In rupees the site states a price before GST and again with it. In dollars or dirhams it states one all-in
 * figure and says nothing about tax (see `lib/currency.ts`), so every "excluding GST", "including 18% GST" and
 * "+ GST" next to a price comes out, a second figure for the same thing is not repeated, and a table row or column
 * that only existed to show the figure with GST is dropped. Runs on the text before the tokens are replaced, so it
 * works on the wording the author wrote and not on numbers.
 */
export function withoutTaxWording(text: string): string {
  let out = text;

  // Tables: a column pair "| {{price:x}} | {{gst:x}} |" keeps the second (all-in) cell only.
  out = out.replace(/(\|\s*)\{\{price:([a-z0-9-]+)\}\}\s*\|\s*(\{\{gst:\2\}\})/g, "$1$3");
  // Tables: the row "Price ..., incl. 18% GST" goes, and the row "Price ..., excl. GST" loses its tax words.
  out = out
    .split("\n")
    .filter((line) => !/^\|\s*[^|]*\b(?:incl\.?|including|with)\s+(?:\d+%\s+)?GST[^|]*\|/i.test(line))
    .map((line) => (/^\|/.test(line) ? line.replace(/,?\s*(?:excl\.?|excluding)\s+(?:\d+%\s+)?GST/i, "") : line))
    .join("\n");

  // "{{price:x}} per user per year excluding GST, or {{gst:x}} including 18% GST": the second half goes.
  out = out.replace(
    new RegExp(String.raw`,?\s+(?:or|which is|and)\s+${AMOUNT}(?:\s+(?:per|/)\s*\w+(?:\s+per\s+\w+)?)?(?:\s+${TAX_WORDS})?`, "gi"),
    (match) => (/\{\{gst:/.test(match) ? "" : match),
  );
  // What is left: tax words after an amount, and "(18% GST)" in a parenthesis.
  out = out.replace(new RegExp(String.raw`(${AMOUNT}[^.\n|{]{0,40}?)[,\s]*\(?${TAX_WORDS}\)?`, "gi"), "$1");
  out = out.replace(/\s*\(\s*\d+%\s+GST\s*\)/g, "");
  return out;
}

/** Replaces every price token in `texts` with the live figure. Same order out as in. */
export async function resolvePriceTokens(texts: string[]): Promise<string[]> {
  const slugs = [...new Set(texts.flatMap(priceTokenSlugs))].sort();
  const quotes = await loadQuotes(slugs.join(","));
  const foreign = slugs.length > 0 ? await foreignCurrency() : null;
  if (foreign) return texts.map((text) => renderForeign(withoutTaxWording(text), quotes, foreign));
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

/** One all-in figure in the visitor's currency: the price with its GST added, converted. */
function allIn(quote: Quote, foreign: Foreign, months = 1): string {
  const inclusive = quote.exGstMinor + gstAmountMinor(quote.exGstMinor, quote.gstRate);
  const view = convertInclusive(Math.round(inclusive / months), foreign.currency, foreign.rates);
  return formatMoney(view.amountMinor, view.currency);
}

/** Replaces the tokens in prose already stripped of tax wording, with all-in figures. */
export function renderForeign(text: string, quotes: Map<string, Quote>, foreign: Foreign): string {
  return text
    .replace(TOKEN, (_, kind: string, slug: string) => {
      const quote = quotes.get(slug);
      if (!quote) return NO_PRICE_TEXT;
      if (kind === "month") return allIn(quote, foreign, 12);
      if (kind === "gstamt") return "";
      return allIn(quote, foreign);
    })
    // The same figure twice in one clause ("AED 4,000, or AED 4,000"): once is enough.
    .replace(/((?:AED|US\$|\$)\s?[\d,]+(?:\.\d+)?)([^.\n|]{0,40}?),?\s+(?:or|which is|and)\s+\1\b(?:\s+per\s+\w+(?:\s+per\s+\w+)?)?/g, "$1$2");
}

export async function resolvePriceToken(text: string): Promise<string> {
  return (await resolvePriceTokens([text]))[0]!;
}
