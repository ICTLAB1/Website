import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { HELD_BACK_FROM_SEARCH, isHeldBackFromSearch } from "@/lib/content/index-readiness";
import { PRODUCT_DEPTH, buyLine, depthWords } from "@/lib/content/product-depth";

const read = (path: string) => readFileSync(path, "utf8");

/** Pages written up in this change; each must carry enough text of its own to be worth an index entry. */
const WRITTEN_UP = Object.keys(PRODUCT_DEPTH);

describe("product pages that are allowed into the index", () => {
  it("have at least 120 words of their own text", () => {
    expect(WRITTEN_UP.length).toBeGreaterThan(0);
    for (const slug of WRITTEN_UP) {
      const words = depthWords(PRODUCT_DEPTH[slug]!, slug);
      expect(words, `${slug} has ${words} words of its own`).toBeGreaterThanOrEqual(120);
    }
  });

  it("do not repeat each other's paragraphs", () => {
    const seen = new Map<string, string>();
    for (const [slug, depth] of Object.entries(PRODUCT_DEPTH)) {
      for (const paragraph of [depth.what, depth.suits, depth.compare, depth.buying, ...depth.includes]) {
        const key = paragraph.toLowerCase().replace(/\s+/g, " ");
        expect(seen.get(key), `${slug} repeats a paragraph from ${seen.get(key)}`).toBeUndefined();
        seen.set(key, slug);
      }
    }
  });

  it("keep the source beside the facts: the publisher's address, or the catalogue build list", () => {
    for (const [slug, depth] of Object.entries(PRODUCT_DEPTH)) {
      if (depth.sourceUrl) expect(depth.sourceUrl, slug).toMatch(/^https:\/\/[a-z.-]+\.(microsoft|sonicwall|sophos)\.com\//);
      else expect(depth.sourceNote, `${slug} has neither a source address nor a source note`).toMatch(/catalogue/i);
    }
  });

  it("contain no price, since prices come only from the catalogue", () => {
    for (const [slug, depth] of Object.entries(PRODUCT_DEPTH)) {
      const text = [depth.what, ...depth.includes, depth.suits, depth.compare, depth.buying].join(" ");
      expect(text, slug).not.toMatch(/₹|\bINR\b|\bRs\.?\s?\d|\$\s?\d/);
    }
  });
});

describe("model-name pages with nothing stored beyond a label", () => {
  it("are held back from search and so are not in the written-up set", () => {
    expect(HELD_BACK_FROM_SEARCH.size).toBeGreaterThan(140);
    for (const slug of HELD_BACK_FROM_SEARCH) {
      expect(PRODUCT_DEPTH[slug], `${slug} is both held back and written up`).toBeUndefined();
      expect(isHeldBackFromSearch(slug)).toBe(true);
    }
  });

  it("are asked not to be indexed, and are left out of the sitemap", () => {
    expect(read("src/app/products/[slug]/page.tsx")).toMatch(/noIndex: isHeldBackFromSearch\(product\.slug\) \? "thin"/);
    expect(read("src/app/sitemap.ts")).toMatch(/if \(isHeldBackFromSearch\(product\.slug\)\) continue;/);
  });
});

describe("every product is reachable from its brand page", () => {
  const brandPage = read("src/app/brands/[slug]/page.tsx");
  const index = read("src/components/marketing/brand-product-index.tsx");
  const shelf = read("src/components/marketing/brand-shelf.tsx");

  it("lists every active product of a brand, with the product name as the link text", () => {
    expect(index).toMatch(/where: \{ brandId, status: "ACTIVE", deletedAt: null \}/);
    expect(index).not.toMatch(/take:/);
    expect(index).toMatch(/<Link href=\{`\/products\/\$\{item\.slug\}`\}[\s\S]*\{item\.name\}/);
  });

  it("falls back to the featured grid only where the index would hold six or fewer", () => {
    expect(index).toMatch(/if \(rows\.length <= 6\) return null;/);
    expect(brandPage).toMatch(/take: 6,/);
  });

  it("shows the index on every brand that has no shelf, and the shelves list all products too", () => {
    expect(brandPage).toMatch(/hasBrandShelf\(brand\.slug\) \? null : <BrandProductIndex/);
    expect(shelf).toMatch(/where: \{ status: "ACTIVE", deletedAt: null, brand: \{ slug: brand \} \}/);
    expect(shelf).not.toMatch(/take: \d+/);
  });
});

describe("the related-products block", () => {
  it("shows six products", () => {
    expect(read("src/app/products/[slug]/page.tsx")).toMatch(/product\.brandId,\s*6,\s*\)/);
  });
});

describe("buyLine", () => {
  it("states licence, term and price as the catalogue holds them", () => {
    expect(buyLine({ licenceType: "SUBSCRIPTION_ANNUAL", termMonths: 12 }, "price on request")).toBe(
      "a 1-year named-user subscription, quoted on request",
    );
    expect(buyLine({ licenceType: "HARDWARE", termMonths: null }, "price on request")).toBe(
      "a configured-to-order build, quoted on request to your configuration and quantity",
    );
    expect(buyLine({ licenceType: "PERPETUAL", termMonths: null }, "₹100 + 18% GST")).toBe(
      "a one-time licence, listed at ₹100 + 18% GST",
    );
  });
});
