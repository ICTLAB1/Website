import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { PRICE_NOTICE_TEXT, PRICE_NOTICE_TITLE } from "@/components/marketing/microsoft-price-notice";

describe("Microsoft price-change notice", () => {
  it("carries the owner's wording exactly", () => {
    expect(PRICE_NOTICE_TITLE).toBe("Price Change Notice");
    expect(PRICE_NOTICE_TEXT).toBe(
      "Effective January 1, 2027, Microsoft will update its commercial cloud pricing in select currencies as part of its annual review of local currency pricing. Expected price hike will be approx. 20% to 25% on NCE & Perpetual licenses respectively.",
    );
  });

  it("is placed on Microsoft pages only", () => {
    expect(readFileSync("src/app/products/[slug]/page.tsx", "utf8")).toContain('product.brand.slug === "microsoft"');
    expect(readFileSync("src/app/brands/[slug]/page.tsx", "utf8")).toContain('brand.slug === "microsoft"');
    expect(readFileSync("src/lib/cms-route.tsx", "utf8")).toContain('badgeBrand === "microsoft"');
  });

  it("respects reduced motion", () => {
    expect(readFileSync("src/app/globals.css", "utf8")).toMatch(/prefers-reduced-motion: reduce\)\s*{\s*\.price-notice/);
  });
});
