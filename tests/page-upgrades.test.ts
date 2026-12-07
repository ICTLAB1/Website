import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { BUYER_FAQS, withBuyerFaqs } from "@/lib/content/buyer-faqs";
import { COMPARE_WITH, PUBLISHER_LINES } from "@/lib/content/page-upgrades";

const slugs = JSON.parse(readFileSync(new URL("../scripts/seo-slugs.json", import.meta.url), "utf8")) as Record<string, string[]>;
const products = new Set([...slugs.products!, ...slugs.newProducts!]);
const posts = new Set([...slugs.posts!, ...slugs.newPosts!]);

/** The nine pages of the December 2026 upgrade (the Windows page lives at its -upgrade address; /products/windows-11-pro redirects to it). */
const NINE = [
  "/blog/what-is-microsoft-365-plans-apps-price-india",
  "/products/microsoft-365-personal",
  "/business-email",
  "/products/adobe-creative-cloud-all-apps-teams",
  "/products/microsoft-365-business-basic",
  "/products/adobe-acrobat-pro-teams",
  "/cad-software",
  "/products/windows-11-pro-upgrade",
  "/products/adobe-illustrator-teams",
];

describe("the nine upgraded pages", () => {
  it.each(NINE)("%s has a compare section with a guide and sibling products", (path) => {
    const entry = COMPARE_WITH[path]!;
    expect(entry, path).toBeDefined();
    expect(entry.guides.length).toBeGreaterThanOrEqual(1);
    expect(entry.products.length).toBeGreaterThanOrEqual(2);
    expect(entry.products.length).toBeLessThanOrEqual(3);
  });

  it("only links to products and articles that exist", () => {
    for (const entry of Object.values(COMPARE_WITH)) {
      for (const link of [...entry.guides, ...entry.products]) {
        if (link.href.startsWith("/products/")) expect(products.has(link.href.slice(10)), link.href).toBe(true);
        else if (link.href.startsWith("/blog/")) expect(posts.has(link.href.slice(6)), link.href).toBe(true);
      }
    }
  });

  it.each(NINE)("%s carries the six buyer questions, one per topic", (path) => {
    const faqs = BUYER_FAQS[path];
    if (!faqs) return; // the blog guides and Personal are covered below
    expect(faqs.map((f) => f.topic).sort()).toEqual(["cancellation", "delivery", "devices", "gst", "renewal", "transfer"]);
  });

  it("covers every one of the nine pages", () => {
    for (const path of NINE) expect(BUYER_FAQS[path], path).toBeDefined();
  });

  it("states no amount of money and avoids the banned words", () => {
    for (const faqs of Object.values(BUYER_FAQS)) {
      for (const faq of faqs) {
        const text = `${faq.question} ${faq.answer}`;
        expect(text).not.toMatch(/₹|\bRs\.?\s?\d|\bINR\s?\d|\$\d/);
        expect(text).not.toMatch(/\bvendors?\b/i);
        expect(text).not.toMatch(/authori[sz]ed (partner|reseller)|best price|lowest price/i);
      }
    }
  });

  it("replaces an older question on the same subject instead of repeating it", () => {
    const own = [
      { question: "Do I get a GST invoice?", answer: "Yes." },
      { question: "Can I pay monthly?", answer: "Depends." },
    ];
    const merged = withBuyerFaqs("/products/microsoft-365-business-basic", own);
    expect(merged.filter((f) => /GST invoice/i.test(f.question))).toHaveLength(1);
    expect(merged.some((f) => f.question === "Can I pay monthly?")).toBe(true);
    expect(merged).toHaveLength(7);
  });

  it("leaves a page with no entry alone", () => {
    const own = [{ question: "Anything?", answer: "Yes." }];
    expect(withBuyerFaqs("/products/not-upgraded", own)).toBe(own);
  });

  it("names a partner line for each publisher page that has no product-page block", () => {
    expect(PUBLISHER_LINES["/cad-software"]).toContain("Autodesk Reseller");
    expect(PUBLISHER_LINES["/business-email"]).toContain("Google Workspace partner");
  });
});
