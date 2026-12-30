import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { allowedUaeQuoteMoves, canMoveUaeQuote, lineNet, lineVat, quoteAsText, quoteTotals, sendProblems } from "@/lib/admin/uae-quote";

const line = (quantity: number, unitFils: number, discountFils = 0, vatPercent = 5) => ({ quantity, unitFils, discountFils, vatPercent });

describe("UAE quotation figures", () => {
  it("works out each line and the totals in fils, VAT per line", () => {
    expect(lineNet(line(3, 10000))).toBe(30000);
    expect(lineNet(line(3, 10000, 5000))).toBe(25000);
    expect(lineVat(line(3, 10000, 5000))).toBe(1250);
    expect(quoteTotals([line(3, 10000, 5000), line(1, 999, 0, 0)])).toEqual({ subtotal: 25999, vat: 1250, total: 27249 });
    expect(lineNet(line(1, 1000, 5000))).toBe(0);
  });

  it("will not mark a quotation sent with no lines, a missing price or a discount bigger than the line", () => {
    expect(sendProblems([])).toEqual(["Add at least one line."]);
    expect(sendProblems([{ ...line(1, 0), productName: "A" }])).toEqual(["A has no price yet."]);
    expect(sendProblems([{ ...line(1, 100, 500), productName: "B" }])).toEqual(["The discount on B is more than the line."]);
    expect(sendProblems([{ ...line(2, 100), productName: "C" }])).toEqual([]);
  });

  it("allows only forward moves", () => {
    expect(allowedUaeQuoteMoves("DRAFT")).toEqual(["SENT"]);
    expect(canMoveUaeQuote("SENT", "ACCEPTED")).toBe(true);
    expect(canMoveUaeQuote("SENT", "DRAFT")).toBe(false);
    expect(canMoveUaeQuote("ACCEPTED", "DECLINED")).toBe(false);
    expect(canMoveUaeQuote("DRAFT", "ACCEPTED")).toBe(false);
  });

  it("writes plain text from the saved figures only, with no company registration or VAT number", () => {
    const text = quoteAsText({
      reference: "UQ-2026-ABC234",
      customerName: "Sam",
      companyName: "Acme",
      validUntil: new Date("2027-01-31T00:00:00Z"),
      paymentTerms: "50% in advance",
      notes: null,
      items: [{ ...line(2, 150000), productName: "Thing", sku: "T-1" }],
    });
    expect(text).toContain("Total: AED 3,150.00");
    expect(text).toContain("Valid until: 2027-01-31");
    expect(text).toContain("Payment terms: 50% in advance");
    expect(text).not.toMatch(/TRN|registration|licen[cs]e no/i);
  });

  it("keeps every quotation action behind the UAE staff check and never reads the rupee quotations", () => {
    const actions = readFileSync("src/app/uae-admin/quote-actions.ts", "utf8");
    expect((actions.match(/requireUaeStaff\(\)/g) ?? []).length).toBe(4);
    expect(actions).not.toMatch(/prisma\.quote\b|prisma\.quoteItem|listPriceMinor/);
    expect(actions).toContain("uaeEnquiryWhere({ reference: reference(formData) })");
    for (const file of ["src/app/uae-admin/quotes/page.tsx", "src/app/uae-admin/quotes/[reference]/page.tsx"]) {
      expect(readFileSync(file, "utf8"), file).toContain("requireUaeStaff()");
    }
  });
});
