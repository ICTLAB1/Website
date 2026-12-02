import { formatMoney } from "@/lib/money";
import { convertInclusive, toDisplay, type DisplayCurrency, type ExchangeRates } from "@/lib/currency";

/**
 * Rendering one price, in whatever currency the visitor is reading.
 *
 * A thin pair of helpers so that a component showing a price does not have to
 * know about exchange rates, and — more importantly — cannot forget the rule
 * that goes with them: GST is written beside a figure in rupees and nowhere
 * else. See `lib/currency.ts` for why.
 *
 * `display` is optional throughout. Absent means rupees, which keeps every
 * caller that only ever shows rupees — the admin panel, the account pages,
 * every email — working exactly as before without threading anything through.
 */
export type PriceDisplay = { currency: DisplayCurrency; rates: ExchangeRates };

/** A price stored before GST, formatted for this visitor. */
export function showPrice(
  baseMinor: number,
  gstRatePercent: number,
  display?: PriceDisplay,
): string {
  if (!display || display.currency === "INR") return formatMoney(baseMinor, "INR");
  const view = toDisplay(baseMinor, gstRatePercent, display.currency, display.rates);
  return formatMoney(view.amountMinor, view.currency);
}

/** An amount that already includes tax — a basket total, a line total. */
export function showInclusive(inclusiveMinor: number, display?: PriceDisplay): string {
  if (!display || display.currency === "INR") return formatMoney(inclusiveMinor, "INR");
  const view = convertInclusive(inclusiveMinor, display.currency, display.rates);
  return formatMoney(view.amountMinor, view.currency);
}

/**
 * Whether GST belongs in the copy next to this price.
 *
 * True in rupees, false in anything else. The one place this rule is expressed,
 * so a component cannot half-apply it.
 */
export function statesTaxSeparately(display?: PriceDisplay): boolean {
  return !display || display.currency === "INR";
}

/**
 * The monthly figure beside an annual one: annual ÷ 12, rounded to the nearest
 * whole unit of currency (rupee, dollar, dirham). Computed, never typed — a
 * figure written into copy is right on the day it is written.
 */
export function monthlyEquivalentMinor(annualMinor: number): number {
  return Math.round(annualMinor / 12 / 100) * 100;
}

/**
 * A variant whose displayed price is the per-user price of a 12-month term billed
 * once a year. A "billed monthly" variant is priced per month already, so dividing
 * it by twelve would be wrong; this is what keeps it out.
 */
export function isAnnualPerUser(variant: { termMonths: number | null; seats: number; name: string }): boolean {
  return variant.termMonths === 12 && variant.seats <= 1 && !/month/i.test(variant.name);
}

/** What a seat is called: "seat" for Autodesk and Adobe, "user" for everything else. */
export function seatUnit(brandSlug: string | null | undefined): "seat" | "user" {
  return brandSlug === "autodesk" || brandSlug === "adobe" ? "seat" : "user";
}

/**
 * The one wording for an annual per-user price, in two parts so a layout can set
 * the figure large and the rest small without ever re-typing the sentence.
 *
 * `amount` is "₹2,040"; `rest` is "/user/year (≈ ₹170/month) + GST". Joined with
 * a space they are exactly "₹2,040 /user/year (≈ ₹170/month) + GST". The monthly
 * figure is annual ÷ 12 to the nearest whole unit, computed here and never typed.
 */
export function annualPriceParts(annualMinor: number, currency = "INR", unit: "user" | "seat" = "user") {
  const monthly = monthlyEquivalentMinor(annualMinor);
  return {
    amount: formatMoney(annualMinor, currency),
    rest: `/${unit}/year (≈ ${formatMoney(monthly, currency)}/month) + GST`,
  };
}

/** "₹2,040 /user/year (≈ ₹170/month) + GST" — the one wording for an annual per-user price. */
export function annualPriceText(annualMinor: number, currency = "INR", unit: "user" | "seat" = "user"): string {
  const { amount, rest } = annualPriceParts(annualMinor, currency, unit);
  return `${amount} ${rest}`;
}
