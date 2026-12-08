import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { RESELLER_INDIA } from "@/lib/content/reseller-india";
import { priceSnippet, SNIPPET_MAX } from "@/lib/catalogue/price-snippet";
import { productQuickAnswer } from "@/components/marketing/product-quick-answer";

const variant = (list: number) => ({ listPriceMinor: list, salePriceMinor: null, gstRatePercent: 18, termMonths: 12, seats: 1, name: "Annual commitment, billed yearly" });
const base = { name: "AutoCAD", variants: [variant(2_400_000)] } as never;

describe("price in the product meta description", () => {
  it("follows the pattern and stays under 155 characters", () => {
    const text = priceSnippet(base, "AutoCAD", "software", true);
    expect(text.length).toBeLessThan(155);
    expect(text).toMatch(/^AutoCAD price in India: ₹[\d,]+ \/user\/year \+ 18% GST\./);
    expect(text).toContain("authorised partner");
    expect(text).toContain("Get a quote from TechZoid.");
    expect(SNIPPET_MAX).toBeLessThan(155);
  });
  it("leaves out 'authorised partner' where the site states no partner designation", () => {
    expect(priceSnippet(base, "AutoCAD", "software", false)).not.toContain("authorised partner");
  });
  it("says quote on request without a price, and shortens a long name instead of overflowing", () => {
    const text = priceSnippet({ name: "x", variants: [] } as never, "Cisco Catalyst IR1800 Rugged Series Routers", "hardware", false);
    expect(text).toContain("quote on request");
    expect(text.length).toBeLessThan(155);
  });
});

describe("quick answer on a product page", () => {
  it("states what it is, who it suits and the price with GST", () => {
    const text = productQuickAnswer({
      slug: "zoho-books", name: "Zoho Books", brandName: "Zoho", categorySlug: "finance-accounting",
      shortDescription: "Accounting, invoicing and GST-compliant filing for Indian businesses.", variants: [variant(1_000_000)],
    } as never);
    expect(text).toMatch(/^Zoho Books: Accounting/);
    expect(text).toContain("It suits businesses that keep their accounts");
    expect(text).toMatch(/Price in India: from ₹[\d,]+ \/user\/year \+ 18% GST/);
  });
});

describe("reseller pages and guides", () => {
  it("each page has six questions and a matching guide that links back", () => {
    for (const page of Object.values(RESELLER_INDIA)) {
      expect(page.faqs).toHaveLength(6);
      expect(page.h1).toMatch(/in India$/);
      const slug = page.guide.href.replace("/blog/", "");
      const guide = JSON.parse(readFileSync(`content/seo/blog-${slug}.json`, "utf8")) as { body: string };
      expect(guide.body).toContain(`](/${page.slug})`);
      expect(guide.body).not.toMatch(/₹\s?\d/);
    }
  });
});
