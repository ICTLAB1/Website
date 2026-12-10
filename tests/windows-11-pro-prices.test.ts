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

import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

import { GuidePriceBlock } from "@/components/catalogue/product-guide";

describe("the price block on a one-time licence", () => {
  const upgrade = { termMonths: null, licenceType: "VOLUME", name: "Per device, perpetual upgrade", listPriceMinor: 1_420_000, salePriceMinor: null, gstRatePercent: 18 };
  const full = { ...upgrade, name: "Windows 11 Pro, full licence", listPriceMinor: 0 };

  it("says Price, with the one-time price, not Price on request or a yearly row", () => {
    const html = renderToStaticMarkup(createElement(GuidePriceBlock, { variants: [upgrade, full], productName: "Windows 11 Pro" }));
    expect(html).toContain(">Price<");
    expect(html).toContain("14,200");
    expect(html).toContain("16,756");
    expect(html).not.toContain("Price on request");
    expect(html).not.toContain("Annual (1 year)");
  });
});
