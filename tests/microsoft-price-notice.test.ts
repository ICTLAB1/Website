import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { PRICE_NOTICE_TEXT } from "@/components/marketing/microsoft-price-notice";

describe("Microsoft price-change banner", () => {
  it("uses neutral wording with no percentage or date claim beyond the month", () => {
    expect(PRICE_NOTICE_TEXT).toBe("Microsoft has announced price changes from January 2027 — ask us for current pricing.");
    expect(PRICE_NOTICE_TEXT).not.toMatch(/%/);
  });

  it("is placed on Microsoft pages only", () => {
    expect(readFileSync("src/app/products/[slug]/page.tsx", "utf8")).toContain('product.brand.slug === "microsoft"');
    expect(readFileSync("src/app/brands/[slug]/page.tsx", "utf8")).toContain('brand.slug === "microsoft"');
    expect(readFileSync("src/lib/cms-route.tsx", "utf8")).toContain('badgeBrand === "microsoft"');
  });

  it("is a slim inline banner: nothing fixed, no overlay and no dimming", () => {
    const source = readFileSync("src/components/marketing/microsoft-price-notice.tsx", "utf8");
    expect(source).not.toMatch(/\bfixed\b|\binset-0\b|backdrop|aria-modal|createPortal/);
  });
});
