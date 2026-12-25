/**
 * Buying from outside India, paid by card.
 *
 * The pure rules, with no database and no clock, so each can be tested on its own.
 *
 * **Priced in the buyer's currency, from the catalogue price and the rate an administrator set.** The
 * catalogue is in rupees. An overseas order is written in US dollars or UAE dirhams, converted per unit
 * with the same rates the currency switcher and foreign-currency quotations use (paise per unit, set in
 * /admin/settings, no default and no live feed). A currency with no rate cannot be offered.
 *
 * **No Indian GST.** A supply billed in a foreign currency to a buyer abroad is treated as an export, as on
 * a foreign-currency quotation (`lib/quote-currency.ts`), so the tax on every line is zero.
 *
 * **A 10% international payment processing fee, added to the goods total and shown as its own line before
 * the buyer pays.** It is compulsory on this route. It is the business's own charge, so it is named for what
 * it is rather than as a fee Stripe bills the customer.
 */

import { convertMinor, ratePaise, type QuoteCurrency } from "@/lib/quote-currency";
import type { ExchangeRates } from "@/lib/currency";

export const INTERNATIONAL_FEE_PERCENT = 10;
export const INTERNATIONAL_FEE_LABEL = "International payment processing fee";

/** The currencies an overseas order can be written in. Rupees are the domestic route, not this one. */
export type OverseasCurrency = Exclude<QuoteCurrency, "INR">;

/**
 * Which currency an overseas order is in: the buyer's own choice if it is priced, otherwise US dollars,
 * otherwise dirhams, otherwise none (the route is then not offered).
 */
export function overseasCurrencyFor(
  preferred: string | null | undefined,
  rates: ExchangeRates,
): OverseasCurrency | null {
  if ((preferred === "USD" || preferred === "AED") && ratePaise(preferred, rates) != null) return preferred;
  if (ratePaise("USD", rates) != null) return "USD";
  if (ratePaise("AED", rates) != null) return "AED";
  return null;
}

/** One unit's price in the order currency, from its rupee catalogue price. Null when no rate is set. */
export function overseasUnitPriceMinor(
  unitPriceInrMinor: number,
  currency: OverseasCurrency,
  rates: ExchangeRates,
): number | null {
  const unit = convertMinor(unitPriceInrMinor, "INR", currency, rates);
  return unit != null && unit > 0 ? unit : null;
}

export type OverseasTotals = {
  subtotalMinor: number;
  feeMinor: number;
  totalMinor: number;
};

/**
 * Goods total, the 10% fee on it, and the sum. The fee is rounded half-up to the minor unit, and is
 * computed from the goods total (there is no tax on this route to include).
 */
export function overseasTotals(lineTotalsMinor: number[]): OverseasTotals {
  const subtotalMinor = lineTotalsMinor.reduce((sum, line) => sum + line, 0);
  const feeMinor = Math.round((subtotalMinor * INTERNATIONAL_FEE_PERCENT) / 100);
  return { subtotalMinor, feeMinor, totalMinor: subtotalMinor + feeMinor };
}

/** ISO country codes this route accepts: any country but India (India buys by quotation or purchase order). */
export function isOverseasCountry(code: string): boolean {
  return /^[A-Z]{2}$/.test(code) && code !== "IN";
}
