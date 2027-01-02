import "server-only";

import { prisma } from "@/lib/db";
import { getRegion } from "@/lib/region-server";
import { getSiteConfig } from "@/lib/site-config";

/**
 * The UAE site shows no price. Every product there is quoted in AED on request.
 *
 * A price that is never read cannot be shown by mistake, so on the UAE host the price fields are taken out
 * of what the catalogue queries return, rather than each page being taught to hide them. A product with no
 * positive price is already a quoted product everywhere on the site (`isQuoteOnly`), so every card, list,
 * product page and structured-data block falls into the quote path by itself.
 *
 * On the Indian host the data is returned untouched, the very same object.
 */
const PRICE_FIELDS = new Set([
  "listPriceMinor",
  "salePriceMinor",
  "unitPriceMinor",
  "priceMinor",
  "basePriceMinor",
  "mrpMinor",
]);

export function stripPrices<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripPrices) as unknown as T;
  if (value && typeof value === "object" && !(value instanceof Date) && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      out[key] = PRICE_FIELDS.has(key) ? (key === "salePriceMinor" ? null : 0) : stripPrices(entry);
    }
    return out as T;
  }
  return value;
}

/**
 * Whether the UAE site shows prices: it does, in dirhams at the exchange rate set for the Indian site's own
 * AED view, as soon as that rate is set. With no rate there is no honest dirham figure, and the UAE site falls
 * back to quote-only rather than show rupees.
 */
export async function uaeShowsPrices(): Promise<boolean> {
  return Boolean((await getSiteConfig()).rates.AED);
}

/**
 * The rupee figure that the site's own AED conversion turns back into exactly `fils`.
 *
 * Pages show a dirham price by converting the stored figure: add the variant's GST, then divide by the AED rate
 * (`lib/currency.toDisplay`). A price set by hand for the UAE is stored in dirhams, so to pass through that same
 * conversion unchanged it is turned into the rupee figure that converts to it. The rounding error is a small
 * fraction of a fils, and the displayed price is a whole dirham.
 */
export function rupeeEquivalentPaise(fils: number, gstRatePercent: number, aedRatePaise: number): number {
  return Math.round((fils * aedRatePaise) / (100 * (1 + gstRatePercent / 100)));
}

type PricedVariant = { sku: string; listPriceMinor: number; gstRatePercent: number };

const isPricedVariant = (value: unknown): value is PricedVariant =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as PricedVariant).sku === "string" &&
  typeof (value as PricedVariant).listPriceMinor === "number" &&
  typeof (value as PricedVariant).gstRatePercent === "number";

function collectVariants(value: unknown, out: PricedVariant[]): void {
  if (Array.isArray(value)) {
    for (const entry of value) collectVariants(entry, out);
  } else if (value && typeof value === "object" && !(value instanceof Date) && Object.getPrototypeOf(value) === Object.prototype) {
    if (isPricedVariant(value)) out.push(value);
    for (const entry of Object.values(value)) collectVariants(entry, out);
  }
}

/**
 * On the UAE site, a product option with a price of its own in dirhams (set in the UAE admin) shows that price,
 * and its sale price is not shown. An option without one keeps the rupee price converted at the AED rate, as before.
 */
export async function withUaePrices<T>(data: T, aedRatePaise: number): Promise<T> {
  const variants: PricedVariant[] = [];
  collectVariants(data, variants);
  if (variants.length === 0) return data;

  const rows = await prisma.uaePrice.findMany({
    where: { variant: { sku: { in: [...new Set(variants.map((variant) => variant.sku))] } } },
    select: { listFils: true, variant: { select: { sku: true } } },
  });
  if (rows.length === 0) return data;
  const fils = new Map(rows.map((row) => [row.variant.sku, row.listFils] as const));

  const rewrite = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(rewrite);
    if (value && typeof value === "object" && !(value instanceof Date) && Object.getPrototypeOf(value) === Object.prototype) {
      const out: Record<string, unknown> = {};
      for (const [key, entry] of Object.entries(value)) out[key] = rewrite(entry);
      if (isPricedVariant(value) && fils.has(value.sku)) {
        out.listPriceMinor = rupeeEquivalentPaise(fils.get(value.sku)!, value.gstRatePercent, aedRatePaise);
        if ("salePriceMinor" in out) out.salePriceMinor = null;
      }
      return out;
    }
    return value;
  };
  return rewrite(data) as T;
}

/** The result of a catalogue query, for this request's site. */
export async function pricesForRegion<T>(data: T): Promise<T> {
  if ((await getRegion()) !== "AE") return data;
  const rate = (await getSiteConfig()).rates.AED;
  return rate ? withUaePrices(data, rate) : stripPrices(data);
}

/** A query function, wrapped so that its result is price-free on the UAE site. */
export function withRegionPrices<A extends unknown[], R>(fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return async (...args: A) => pricesForRegion(await fn(...args));
}
