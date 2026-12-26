import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SINGLE_PRODUCT_BRAND_PAGES, brandPagePath } from "@/lib/brand-hubs";

describe("internal links to brands", () => {
  it("send a single-product brand straight to its product, and every other brand to its page", () => {
    expect(brandPagePath("wondershare")).toBe("/products/wondershare-filmora");
    expect(brandPagePath("microsoft-x")).toBe("/brands/microsoft-x");
  });
  it("match the permanent redirects kept for inbound links, so the two cannot drift", () => {
    const config = readFileSync("next.config.ts", "utf8");
    for (const [slug, destination] of Object.entries(SINGLE_PRODUCT_BRAND_PAGES)) {
      expect(config).toContain(`{ source: "/brands/${slug}", destination: "${destination}", statusCode: 301 }`);
    }
  });
});
