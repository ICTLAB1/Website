import { parseRupees, toFieldValue, type ParsedAmount } from "@/lib/admin/price-rows";

/**
 * Parsing for the UAE admin's price table. Dirhams are typed as "1200", "1,200" or "999.50" and stored as fils
 * (hundredths of a dirham), before VAT. Nothing is ever derived from a rupee figure.
 */

export const parseDirhams = parseRupees;
export const dirhamField = toFieldValue;

export type UaeRowCheck =
  | { ok: true; list: number | null; sale: number | null; vat: number }
  | { ok: false; reason: string };

/**
 * A blank (or 0) list price means "no UAE price": the option is shown as price on request. A sale price must be
 * below the list price, or it would print a discount that does not exist. VAT is a whole percentage, 0 to 25.
 */
export function checkUaeRow(list: ParsedAmount, sale: ParsedAmount, vatText: string): UaeRowCheck {
  if (!list.ok) return { ok: false, reason: list.reason };
  if (!sale.ok) return { ok: false, reason: sale.reason };
  const vatRaw = vatText.trim();
  const vat = vatRaw === "" ? 5 : Number(vatRaw);
  if (!Number.isInteger(vat) || vat < 0 || vat > 25) return { ok: false, reason: "VAT must be a whole number from 0 to 25." };
  const listFils = list.minor && list.minor > 0 ? list.minor : null;
  if (listFils === null) {
    if (sale.minor !== null) return { ok: false, reason: "A price on request cannot have a sale price." };
    return { ok: true, list: null, sale: null, vat };
  }
  if (sale.minor !== null && (sale.minor <= 0 || sale.minor >= listFils)) {
    return { ok: false, reason: "The sale price must be above 0 and below the list price." };
  }
  return { ok: true, list: listFils, sale: sale.minor, vat };
}
