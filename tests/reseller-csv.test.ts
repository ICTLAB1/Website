import { describe, expect, it } from "vitest";
import { orderSheetCsv, parseImport } from "@/lib/reseller/csv";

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

import { toCsv } from "@/lib/reseller/csv";
describe("toCsv", () => {
  it("quotes, escapes and neutralises", () => {
    expect(toCsv([["a", "b,c", '=SUM(1)', null, 3]])).toBe('a,"b,c",\'=SUM(1),,3\r\n');
  });
});
