import { describe, expect, it } from "vitest";

import { fixWindowsPrices } from "../prisma/content-migrations/2026-12-windows-11-pro-prices";

describe("Windows 11 Pro article prices", () => {
  it("replaces every old figure with ₹14,200 and ₹16,756", () => {
    const text = "costs ₹15,887 per device excluding GST, about ₹18,747 including 18% GST. The ₹15,887 excludes GST; it comes to about ₹18,747.";
    const out = fixWindowsPrices(text);
    expect(out).not.toMatch(/15,887|18,747/);
    expect(out).toContain("₹14,200 per device excluding GST, ₹16,756 including 18% GST");
  });

  it("leaves text that already has the right price alone", () => {
    const ok = "₹14,200 per device, ₹16,756 including 18% GST.";
    expect(fixWindowsPrices(ok)).toBe(ok);
  });
});
