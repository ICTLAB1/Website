import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";
import { SHOW_LIST_PRICE_DISCOUNTS } from "@/lib/money";

describe("the duplicate Microsoft 365 plan pages", () => {
  it("redirect permanently (301) to the product pages", async () => {
    const rules = (await nextConfig.redirects?.()) ?? [];
    for (const plan of ["standard", "premium"]) {
      const rule = rules.find((r) => r.source === `/microsoft-365/business-${plan}`);
      expect(rule?.destination).toBe(`/products/microsoft-365-business-${plan}`);
      expect((rule as { statusCode?: number }).statusCode).toBe(301);
    }
  });
});

describe("list-price discounts", () => {
  it("stay hidden until a published list price is confirmed", () => {
    expect(SHOW_LIST_PRICE_DISCOUNTS).toBe(false);
  });
});
