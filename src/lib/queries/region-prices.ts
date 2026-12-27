import "server-only";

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

/** The result of a catalogue query, for this request's site. */
export async function pricesForRegion<T>(data: T): Promise<T> {
  if ((await getRegion()) !== "AE") return data;
  return (await uaeShowsPrices()) ? data : stripPrices(data);
}

/** A query function, wrapped so that its result is price-free on the UAE site. */
export function withRegionPrices<A extends unknown[], R>(fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return async (...args: A) => pricesForRegion(await fn(...args));
}
