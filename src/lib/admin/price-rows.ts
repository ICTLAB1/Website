/**
 * Parsing and arithmetic for the bulk price panel, kept free of the database so it can be tested.
 *
 * Prices are stored as paise (minor units). People type rupees: "10320", "1,41,250" or "999.50".
 * Nothing here guesses: anything that is not a plain amount is refused with a reason.
 */

export type ParsedAmount = { ok: true; minor: number | null } | { ok: false; reason: string };

/** "" means no value. Commas are accepted (Indian grouping); a currency sign is not. */
export function parseRupees(raw: string | null | undefined): ParsedAmount {
  const text = (raw ?? "").trim().replace(/,/g, "");
  if (text === "") return { ok: true, minor: null };
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return { ok: false, reason: "Enter an amount such as 10320 or 999.50." };
  const minor = Math.round(Number(text) * 100);
  if (!Number.isSafeInteger(minor) || minor > 100_000_000_00) return { ok: false, reason: "That amount is too large." };
  return { ok: true, minor };
}

export type RowCheck = { ok: true; list: number; sale: number | null } | { ok: false; reason: string };

/**
 * A list price of zero is allowed: the catalogue reads it as "price on request". A sale price must be
 * below the list price, or it would print a discount that does not exist.
 */
export function checkRow(list: ParsedAmount, sale: ParsedAmount): RowCheck {
  if (!list.ok) return { ok: false, reason: list.reason };
  if (list.minor === null) return { ok: false, reason: "Enter a list price, or 0 for price on request." };
  if (!sale.ok) return { ok: false, reason: sale.reason };
  if (sale.minor !== null) {
    if (list.minor === 0) return { ok: false, reason: "A price on request cannot have a sale price." };
    if (sale.minor <= 0 || sale.minor >= list.minor) return { ok: false, reason: "The sale price must be above 0 and below the list price." };
  }
  return { ok: true, list: list.minor, sale: sale.minor };
}

/** A percentage change, rounded to a whole rupee. Zero stays zero (price on request). */
export function adjustMinor(minor: number, percent: number): number {
  if (minor <= 0) return minor;
  return Math.max(100, Math.round((minor * (1 + percent / 100)) / 100) * 100);
}

/** Paise to the plain number a form field shows: 1032000 becomes "10320", 99950 becomes "999.50". */
export function toFieldValue(minor: number | null): string {
  if (minor === null) return "";
  return minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2);
}
