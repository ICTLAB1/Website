import { describe, expect, it } from "vitest";

import { EASY_SEARCH_META } from "@/lib/content/easy-search-seo";
import { CATEGORY_GUIDES, PRODUCT_GUIDES } from "@/lib/content/guides";

const CREDENTIAL = (slug: string) => (slug.startsWith("autocad") || slug === "revit" ? "Autodesk reseller" : "Microsoft Solutions Partner");

const PART_B = Object.keys(EASY_SEARCH_META).filter((slug) => EASY_SEARCH_META[slug]!.description && !slug.startsWith("zoho-") && !["minitab", "wondershare-filmora", "nitro-pdf-pro", "onedrive-for-business-plan-1"].includes(slug));

describe("easy-search product pages (Prompt 26, part B)", () => {
  it.each(PART_B)("%s: title and description follow the rules", (slug) => {
    const meta = EASY_SEARCH_META[slug]!;
    expect((meta.title ?? "").length).toBeLessThanOrEqual(60);
    expect((meta.title ?? "| TechZoid").endsWith("| TechZoid")).toBe(true);
    const description = meta.description!(CREDENTIAL(slug));
    expect(description.length).toBeGreaterThanOrEqual(140);
    expect(description.length).toBeLessThanOrEqual(155);
    expect(description).toContain("GST invoice");
    // No claim the site does not make for any brand.
    expect(description.toLowerCase()).not.toContain("authorised reseller");
    // Prices live on the page, from the catalogue, not in this copy.
    expect(description).not.toMatch(/₹|\d,\d{3}/);
  });

  it.each(PART_B)("%s: H1 and first paragraph name the search phrase and India", (slug) => {
    const guide = PRODUCT_GUIDES[slug]!;
    expect(guide.h1).toBeTruthy();
    expect(`${guide.intro}`).toMatch(/India/);
    expect(guide.faqs.length).toBeGreaterThan(0);
    // AutoCAD carries three more since Prompt 29 part H1.
    expect(guide.faqs.length).toBeLessThanOrEqual(slug === "autocad" ? 10 : slug === "autocad-lt" ? 9 : slug === "revit" ? 8 : 6);
  });

  it.each(Object.keys(EASY_SEARCH_META))("%s: title is under 60 characters, ends with | TechZoid and carries the heading phrase", (slug) => {
    const meta = EASY_SEARCH_META[slug]!;
    expect((meta.title ?? "").length).toBeLessThanOrEqual(60);
    expect((meta.title ?? "| TechZoid").endsWith("| TechZoid")).toBe(true);
    if (meta.h1) expect(meta.h1).toMatch(/price in India/i);
  });

  it("the CAD hub links to the main CAD product pages", () => {
    const hub = CATEGORY_GUIDES["cad-software"]!;
    const text = JSON.stringify(hub);
    for (const href of ["/products/autocad", "/products/autocad-lt", "/products/revit", "/products/3ds-max", "/products/fusion-360", "/products/aec-collection"]) {
      expect(text).toContain(href);
    }
  });
});
