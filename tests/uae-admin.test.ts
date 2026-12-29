import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { checkUaeRow, dirhamField, parseDirhams } from "@/lib/admin/uae-price-rows";
import { isStaff, isUaeStaff } from "@/lib/auth/guards";

const check = (list: string, sale = "", vat = "") => checkUaeRow(parseDirhams(list), parseDirhams(sale), vat);

describe("UAE admin price rows", () => {
  it("accepts dirham amounts and stores them as fils", () => {
    expect(check("1,200")).toEqual({ ok: true, list: 120000, sale: null, vat: 5 });
    expect(check("999.50", "800", "5")).toEqual({ ok: true, list: 99950, sale: 80000, vat: 5 });
    expect(dirhamField(99950)).toBe("999.50");
    expect(dirhamField(120000)).toBe("1200");
  });

  it("treats a blank or zero list price as price on request", () => {
    expect(check("")).toEqual({ ok: true, list: null, sale: null, vat: 5 });
    expect(check("0")).toEqual({ ok: true, list: null, sale: null, vat: 5 });
    expect(check("", "10").ok).toBe(false);
  });

  it("refuses a sale price that is not below the list price, bad amounts and a bad VAT rate", () => {
    expect(check("100", "100").ok).toBe(false);
    expect(check("100", "150").ok).toBe(false);
    expect(check("AED 100").ok).toBe(false);
    expect(check("100", "", "5.5").ok).toBe(false);
    expect(check("100", "", "30").ok).toBe(false);
  });
});

describe("who may use which admin", () => {
  it("keeps the two admins apart", () => {
    expect(isStaff({ role: "ADMIN", region: "IN" })).toBe(true);
    expect(isStaff({ role: "ADMIN", region: "AE" })).toBe(false);
    expect(isUaeStaff({ role: "ADMIN", region: "AE" })).toBe(true);
    expect(isUaeStaff({ role: "ADMIN", region: "IN" })).toBe(false);
    expect(isUaeStaff({ role: "CUSTOMER", region: "AE" })).toBe(false);
  });

  it("serves the UAE admin only on the UAE host, and its code never reads the rupee catalogue prices", () => {
    const proxy = readFileSync("src/proxy.ts", "utf8");
    expect(proxy).toContain("rewriteTo = `/uae-admin${pathname.slice(\"/admin\".length)}`");
    expect(proxy).toMatch(/uae-admin" \|\| pathname\.startsWith\("\/uae-admin\/"\)\) rewriteTo = "\/_not-served-here"/);
    for (const file of ["src/app/uae-admin/actions.ts", "src/app/uae-admin/prices/page.tsx", "src/app/uae-admin/page.tsx"]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/listPriceMinor|salePriceMinor|prisma\.price\b/);
    }
  });
});
