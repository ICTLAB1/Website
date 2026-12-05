import { describe, expect, it } from "vitest";

import { adjustMinor, checkRow, parseRupees, toFieldValue } from "@/lib/admin/price-rows";

describe("parseRupees", () => {
  it("reads plain and Indian-grouped amounts into paise", () => {
    expect(parseRupees("10320")).toEqual({ ok: true, minor: 1_032_000 });
    expect(parseRupees("1,41,250")).toEqual({ ok: true, minor: 14_125_000 });
    expect(parseRupees("999.5")).toEqual({ ok: true, minor: 99_950 });
  });
  it("treats an empty field as no value", () => {
    expect(parseRupees("  ")).toEqual({ ok: true, minor: null });
  });
  it("refuses anything that is not an amount", () => {
    for (const bad of ["₹100", "abc", "1.234", "-5", "1e5", "10 000"]) expect(parseRupees(bad).ok).toBe(false);
  });
});

describe("checkRow", () => {
  const ok = (v: string) => parseRupees(v);
  it("accepts a list price with no sale price, and zero as price on request", () => {
    expect(checkRow(ok("5000"), ok(""))).toEqual({ ok: true, list: 500_000, sale: null });
    expect(checkRow(ok("0"), ok(""))).toEqual({ ok: true, list: 0, sale: null });
  });
  it("requires a list price", () => {
    expect(checkRow(ok(""), ok("")).ok).toBe(false);
  });
  it("refuses a sale price at or above list, or on a price on request", () => {
    expect(checkRow(ok("5000"), ok("5000")).ok).toBe(false);
    expect(checkRow(ok("5000"), ok("6000")).ok).toBe(false);
    expect(checkRow(ok("0"), ok("100")).ok).toBe(false);
    expect(checkRow(ok("5000"), ok("4500")).ok).toBe(true);
  });
});

describe("adjustMinor", () => {
  it("applies a percentage and rounds to a whole rupee", () => {
    expect(adjustMinor(1_032_000, 10)).toBe(1_135_200);
    expect(adjustMinor(999_950, 3)).toBe(1_029_900);
    expect(adjustMinor(1_032_000, -10)).toBe(928_800);
  });
  it("leaves price on request alone", () => {
    expect(adjustMinor(0, 50)).toBe(0);
  });
});

describe("toFieldValue", () => {
  it("shows whole rupees without decimals", () => {
    expect(toFieldValue(1_032_000)).toBe("10320");
    expect(toFieldValue(99_950)).toBe("999.50");
    expect(toFieldValue(null)).toBe("");
  });
});
