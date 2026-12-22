import { resolveCurrency, type CurrencyOption, type DisplayCurrency, type ExchangeRates, availableCurrencies } from "@/lib/currency";

/**
 * Which currency a visitor reads prices in before they have chosen one.
 *
 * - In India: rupees, and only rupees. The catalogue, the invoice and the
 *   payment are in rupees, and an Indian buyer has no use for a converted figure.
 * - In the UAE: dirhams.
 * - Anywhere else: US dollars.
 * - Where the country cannot be worked out (a private or unrecognised address),
 *   and for search-engine and other automated visitors: rupees. A crawler must
 *   see the same prices as the structured data and the search snippets, and a
 *   guess that turns out wrong should fall back to the currency the business
 *   actually trades in.
 *
 * A currency with no rate set is never used: the result falls back to rupees,
 * as everywhere else (see `resolveCurrency`).
 */

const BOT = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|price-check|curl|wget|python-requests|node-fetch|undici|axios/i;

export function isAutomatedVisitor(userAgent: string | null | undefined): boolean {
  return !userAgent || BOT.test(userAgent);
}

export function defaultCurrencyForCountry(country: string | null, rates: ExchangeRates): DisplayCurrency {
  if (!country || country === "IN") return "INR";
  return resolveCurrency(country === "AE" ? "AED" : "USD", rates);
}

export type VisitorCurrency = { currency: DisplayCurrency; options: CurrencyOption[] };

/**
 * The currency and the choices on offer.
 *
 * `requested` is the visitor's own earlier choice (the cookie). It is respected
 * everywhere except India, where rupees are fixed and there is nothing to choose.
 */
export function currencyForVisitor(input: {
  country: string | null;
  userAgent: string | null | undefined;
  requested: unknown;
  rates: ExchangeRates;
}): VisitorCurrency {
  const { country, userAgent, requested, rates } = input;
  const all = availableCurrencies(rates);
  if (isAutomatedVisitor(userAgent)) {
    // An explicit choice still works for a person testing with a header-less client; a crawler has no cookie.
    return { currency: resolveCurrency(requested, rates), options: all };
  }
  if (country === "IN") return { currency: "INR", options: all.filter((option) => option.code === "INR") };
  if (requested !== undefined && requested !== null && requested !== "") {
    return { currency: resolveCurrency(requested, rates), options: all };
  }
  return { currency: defaultCurrencyForCountry(country, rates), options: all };
}
