import { describe, expect, it } from "vitest";
import { cleanCatalogueHref, rewriteCatalogueLinks, CATEGORY_LANDING } from "@/lib/catalogue/clean-links";
import { BRAND_GUIDES } from "@/lib/content/guides";
import { BRANDS_WITH_HUB, CATEGORY_LANDING as MIGRATION_LANDING } from "../prisma/content-migrations/2026-12-filter-links-to-landing-pages";

describe("the migration's copy of the rule", () => {
  it("matches the app's category map and brand hub list", () => {
    expect(MIGRATION_LANDING).toEqual(CATEGORY_LANDING);
    expect([...BRANDS_WITH_HUB].sort()).toEqual(Object.keys(BRAND_GUIDES).sort());
  });
});

const pages = new Set(["microsoft", "adobe", "zoho"]);
const has = (slug: string) => pages.has(slug);

describe("cleanCatalogueHref", () => {
  it("sends a brand to its page when it has one", () => {
    expect(cleanCatalogueHref("brand=adobe", has)).toBe("/brands/adobe");
    expect(cleanCatalogueHref("brand=microsoft&category=operating-systems", has)).toBe("/brands/microsoft");
    expect(cleanCatalogueHref("brand=zoho&amp;category=business-suites", has)).toBe("/brands/zoho");
  });
  it("sends a brand with no page to the plain catalogue", () => {
    expect(cleanCatalogueHref("brand=quick-heal", has)).toBe("/products");
  });
  it("sends a category to its landing page, or to the plain catalogue", () => {
    expect(cleanCatalogueHref("category=engineering-cad", has)).toBe("/cad-software");
    expect(cleanCatalogueHref("category=productivity-collaboration", has)).toBe("/microsoft-365");
    expect(cleanCatalogueHref("category=cloud-platforms", has)).toBe("/products");
  });
  it("sends anything else (search, sort, several values) to the plain catalogue", () => {
    expect(cleanCatalogueHref("q=autocad", has)).toBe("/products");
    expect(cleanCatalogueHref("sort=newest&max=5000", has)).toBe("/products");
    expect(cleanCatalogueHref("category=storage&category=networking", has)).toBe("/products");
  });
});

describe("rewriteCatalogueLinks", () => {
  it("rewrites Markdown, HTML and JSON links and leaves the rest alone", () => {
    const text =
      'See [Adobe](/products?brand=adobe) or <a href="/products?category=cloud-platforms&amp;sort=newest">cloud</a>, ' +
      '{"href":"/products?category=engineering-cad"} and /products/autocad and /products itself.';
    const result = rewriteCatalogueLinks(text, has);
    expect(result.count).toBe(3);
    expect(result.text).toBe(
      'See [Adobe](/brands/adobe) or <a href="/products">cloud</a>, ' +
        '{"href":"/cad-software"} and /products/autocad and /products itself.',
    );
  });
  it("keeps a fragment and a full address's host", () => {
    expect(rewriteCatalogueLinks("https://techzoidtechnologies.com/products?brand=adobe#top", has).text).toBe(
      "https://techzoidtechnologies.com/brands/adobe#top",
    );
  });
  it("is idempotent", () => {
    const once = rewriteCatalogueLinks("[x](/products?category=storage)", has).text;
    expect(rewriteCatalogueLinks(once, has)).toEqual({ text: once, count: 0 });
  });
});
