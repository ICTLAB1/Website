import type { UaeQuoteStatus } from "@prisma/client";

/** The figures of a UAE quotation. Everything is in fils (1/100 of a dirham); nothing is stored, it is always worked out. */

export type QuoteLine = { quantity: number; unitFils: number; discountFils: number; vatPercent: number };

/** One line before VAT: quantity times unit price, less the line discount, never below zero. */
export function lineNet(line: QuoteLine): number {
  return Math.max(0, line.quantity * line.unitFils - line.discountFils);
}

export function lineVat(line: QuoteLine): number {
  return Math.round((lineNet(line) * line.vatPercent) / 100);
}

export function quoteTotals(lines: QuoteLine[]) {
  const subtotal = lines.reduce((sum, line) => sum + lineNet(line), 0);
  const vat = lines.reduce((sum, line) => sum + lineVat(line), 0);
  return { subtotal, vat, total: subtotal + vat };
}

/** Why a quotation cannot be marked as sent yet, in words. Empty means it can. */
export function sendProblems(lines: Array<QuoteLine & { productName: string }>): string[] {
  if (lines.length === 0) return ["Add at least one line."];
  const problems: string[] = [];
  for (const line of lines) {
    if (line.unitFils <= 0) problems.push(`${line.productName} has no price yet.`);
    if (line.discountFils > line.quantity * line.unitFils) problems.push(`The discount on ${line.productName} is more than the line.`);
  }
  return problems;
}

export const UAE_QUOTE_STATUSES: UaeQuoteStatus[] = ["DRAFT", "SENT", "ACCEPTED", "DECLINED", "EXPIRED"];

export const UAE_QUOTE_LABELS: Record<UaeQuoteStatus, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

const MOVES: Record<UaeQuoteStatus, UaeQuoteStatus[]> = {
  DRAFT: ["SENT"],
  SENT: ["ACCEPTED", "DECLINED", "EXPIRED"],
  ACCEPTED: [],
  DECLINED: [],
  EXPIRED: [],
};

export function allowedUaeQuoteMoves(from: UaeQuoteStatus): UaeQuoteStatus[] {
  return MOVES[from];
}

export function canMoveUaeQuote(from: UaeQuoteStatus, to: UaeQuoteStatus): boolean {
  return MOVES[from].includes(to);
}

const aed = (fils: number) =>
  `AED ${(fils / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * The quotation as plain text, ready to paste into an email. It states only what is on the quotation:
 * the lines, the totals, the validity date and the payment terms if they were typed. No company registration or VAT
 * number is printed because none is stored here.
 */
export function quoteAsText(quote: {
  reference: string;
  customerName: string;
  companyName: string;
  validUntil: Date | null;
  paymentTerms: string | null;
  notes: string | null;
  items: Array<QuoteLine & { productName: string; sku: string }>;
}): string {
  const totals = quoteTotals(quote.items);
  const lines = quote.items.map((item, index) => {
    const parts = [`${index + 1}. ${item.productName} (${item.sku})`, `   ${item.quantity} x ${aed(item.unitFils)}`];
    if (item.discountFils > 0) parts.push(`   Discount: ${aed(item.discountFils)}`);
    parts.push(`   Line total before VAT: ${aed(lineNet(item))}; VAT ${item.vatPercent}%: ${aed(lineVat(item))}`);
    return parts.join("\n");
  });
  const out = [
    `Quotation ${quote.reference}`,
    `For: ${quote.customerName}, ${quote.companyName}`,
    "",
    ...lines,
    "",
    `Subtotal (before VAT): ${aed(totals.subtotal)}`,
    `VAT: ${aed(totals.vat)}`,
    `Total: ${aed(totals.total)}`,
  ];
  if (quote.validUntil) out.push("", `Valid until: ${quote.validUntil.toISOString().slice(0, 10)}`);
  if (quote.paymentTerms?.trim()) out.push(`Payment terms: ${quote.paymentTerms.trim()}`);
  if (quote.notes?.trim()) out.push("", quote.notes.trim());
  return out.join("\n");
}
