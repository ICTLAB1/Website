import { taxHeads, taxTreatment, type TaxHead } from "@/lib/gstin";

/** Indian financial year of a date, April to March, as "2026-27". */
export function financialYear(date: Date): string {
  // IST is UTC+5:30; shift so an order late on 31 March UTC lands on 1 April IST.
  const ist = new Date(date.getTime() + 5.5 * 3600 * 1000);
  const year = ist.getUTCFullYear();
  const start = ist.getUTCMonth() >= 3 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** Sequential, gap-free within a financial year: TZR/2026-27/00001. */
export function invoiceNumber(fy: string, sequence: number): string {
  return `TZR/${fy}/${String(sequence).padStart(5, "0")}`;
}

export type InvoiceLine = { lineMinor: number; gstRatePercent: number };

/**
 * Tax grouped by rate and split into CGST+SGST or IGST by place of supply.
 * When either GSTIN is missing the split is not guessed: a single GST line.
 */
export function invoiceTax(lines: InvoiceLine[], supplierGstin: string | null, buyerGstin: string | null): { heads: TaxHead[]; taxMinor: number } {
  const treatment = taxTreatment(supplierGstin, buyerGstin);
  const byRate = new Map<number, number>();
  for (const line of lines) {
    const tax = Math.round((line.lineMinor * line.gstRatePercent) / 100);
    byRate.set(line.gstRatePercent, (byRate.get(line.gstRatePercent) ?? 0) + tax);
  }
  const heads: TaxHead[] = [];
  for (const [rate, amount] of [...byRate.entries()].sort((a, b) => a[0] - b[0])) heads.push(...taxHeads(amount, rate, treatment));
  return { heads, taxMinor: [...byRate.values()].reduce((sum, v) => sum + v, 0) };
}
