import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { INBOUND_TARGETS, inboundLinksFor } from "@/lib/content/inbound-links";
import { BLOG_SNIPPETS } from "@/lib/content/blog-snippets";

const slugs = JSON.parse(readFileSync(new URL("../scripts/seo-slugs.json", import.meta.url), "utf8")) as Record<string, string[]>;
const products = new Set([...slugs.products!, ...slugs.newProducts!]);
const posts = new Set([...slugs.posts!, ...slugs.newPosts!]);

const known = (href: string) =>
  href.startsWith("/products/") ? products.has(href.slice(10)) : href.startsWith("/blog/") ? posts.has(href.slice(6)) : true;

describe("inbound links for the pages near page one (Prompt 26, part C)", () => {
  it("covers the twelve pages, each linked from two to five related pages", () => {
    expect(INBOUND_TARGETS.map((t) => t.href).sort()).toEqual(
      [
        "/adobe-photoshop",
        "/blog/adobe-premiere-pro-price-in-india",
        "/blog/autocad-subscription-price-in-india",
        "/blog/what-is-microsoft-365-plans-apps-price-india",
        "/products/microsoft-office-home-2024",
        "/price-list",
        "/products/microsoft-office-ltsc-professional-plus-2024",
        "/products/microsoft-office-ltsc-standard-2024",
        "/products/revit",
        "/products/visio-plan-1",
        "/products/windows-11-pro-upgrade",
        "/zoho-crm",
      ].sort(),
    );
    for (const target of INBOUND_TARGETS) {
      expect(target.from.length, target.href).toBeGreaterThanOrEqual(2);
      expect(target.from.length, target.href).toBeLessThanOrEqual(5);
      expect(target.from, target.href).not.toContain(target.href);
    }
  });

  it("only links to products and articles that exist, and uses descriptive text", () => {
    for (const target of INBOUND_TARGETS) {
      expect(known(target.href), target.href).toBe(true);
      for (const from of target.from) expect(known(from), from).toBe(true);
      expect(target.label).not.toMatch(/click here|read more|^here$/i);
      expect(target.label.split(" ").length).toBeGreaterThanOrEqual(3);
    }
  });

  it("gives a source page its links, and a page with none renders nothing", () => {
    expect(inboundLinksFor("/products/autocad").map((l) => l.href)).toEqual(
      expect.arrayContaining(["/blog/autocad-subscription-price-in-india", "/products/revit"]),
    );
    expect(inboundLinksFor("/blog/windows-11-pro-upgrade-licence-price-in-india").map((l) => l.href)).toContain("/products/windows-11-pro-upgrade");
    expect(inboundLinksFor("/products/windows-11-pro-upgrade")).toEqual([]);
  });

  it("the three articles carry a search-result title", () => {
    for (const slug of ["autocad-subscription-price-in-india", "adobe-premiere-pro-price-in-india", "what-is-microsoft-365-plans-apps-price-india"]) {
      expect(BLOG_SNIPPETS[slug]!.titles, slug).toBeDefined();
    }
  });
});
