import { describe, expect, it } from "vitest";
import { financialYear, invoiceNumber, invoiceTax } from "@/lib/reseller/invoice-math";
import { orderSheetCsv, parseImport } from "@/lib/reseller/csv";

const MH = "27AAPFU0939F1ZV"; // state 27
const KA = "29AAPFU0939F1ZV"; // state 29

describe("financial year and invoice numbers", () => {
  it("rolls over on 1 April, India time", () => {
    expect(financialYear(new Date("2026-03-31T10:00:00Z"))).toBe("2025-26");
    expect(financialYear(new Date("2026-03-31T19:00:00Z"))).toBe("2026-27"); // 00:30 IST on 1 April
    expect(financialYear(new Date("2026-11-29T00:00:00Z"))).toBe("2026-27");
  });
  it("pads the sequence", () => expect(invoiceNumber("2026-27", 7)).toBe("TZR/2026-27/00007"));
});

describe("invoice tax", () => {
  const lines = [{ lineMinor: 10001, gstRatePercent: 18 }, { lineMinor: 5000, gstRatePercent: 18 }];
  it("splits CGST and SGST within a state and sums back", () => {
    const { heads, taxMinor } = invoiceTax(lines, MH, MH);
    expect(heads.map((h) => h.label)).toEqual(["CGST", "SGST"]);
    expect(heads.reduce((s, h) => s + h.amountMinor, 0)).toBe(taxMinor);
  });
  it("uses IGST across states", () => expect(invoiceTax(lines, MH, KA).heads.map((h) => h.label)).toEqual(["IGST"]));
  it("does not guess without a GSTIN", () => expect(invoiceTax(lines, MH, null).heads.map((h) => h.label)).toEqual(["GST"]));
});

describe("order sheet and import", () => {
  it("neutralises spreadsheet formulas and quotes commas", () => {
    const csv = orderSheetCsv([{ reference: "R1", reseller: "=cmd()", customer: "A, B", tenantDomain: "a.in", sku: "S", product: "P", seats: 2, costUnitMinor: 12345 }]);
    expect(csv).toContain("'=cmd()");
    expect(csv).toContain('"A, B"');
    expect(csv).toContain("123.45");
  });
  it("reads columns by header, in any order", () => {
    const { rows, errors } = parseImport("Status,Order,Distributor order,SKU,Subscription\nProvisioned,RSO-1,ING-9,SKU1,sub-1");
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({ reference: "RSO-1", status: "PROVISIONED", channelOrderRef: "ING-9", sku: "SKU1", subscriptionRef: "sub-1" });
  });
  it("reports bad rows instead of dropping them silently", () => {
    const { rows, errors } = parseImport("Order,Status\nRSO-1,teleported\n,submitted");
    expect(rows).toHaveLength(0);
    expect(errors).toHaveLength(2);
  });
  it("demands an Order column", () => expect(parseImport("Status\nsubmitted").errors[0]).toMatch(/Order/));
});
