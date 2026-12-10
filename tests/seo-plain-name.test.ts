import { describe, expect, it } from "vitest";

import { CATEGORY_GUIDES, PRODUCT_GUIDES, categoryPageFor } from "@/lib/content/guides";

/** The pages written to be found by the plain product name (December 2026). */
const PLAIN_NAME_PRODUCTS = Object.values(PRODUCT_GUIDES).filter((guide) => guide.whatIs);
const PLAIN_NAME_CATEGORIES = ["cad-software", "bim-software", "video-editing-software", "architecture-software"];

describe("pages written for the plain product name", () => {
  it("covers the pages that were asked for", () => {
    const slugs = PLAIN_NAME_PRODUCTS.map((guide) => guide.slug);
    for (const slug of [
      "autocad",
      "autocad-lt",
      "revit",
      "adobe-illustrator-teams",
      "adobe-acrobat-pro-teams",
      "adobe-creative-cloud-all-apps-teams",
      "microsoft-365-business-basic",
      "microsoft-365-business-standard",
      "microsoft-365-business-premium",
      "microsoft-office-ltsc-professional-plus-2024",
      "microsoft-365-personal",
      "microsoft-365-family",
    ]) {
      expect(slugs, slug).toContain(slug);
    }
  });

  it.each(PLAIN_NAME_PRODUCTS.map((guide) => [guide.slug, guide] as const))("%s: title, description and headings are in range", (_slug, guide) => {
    expect(guide.seoTitle, "seoTitle").toBeTruthy();
    expect(guide.seoTitle!.length).toBeLessThanOrEqual(60);
    // These two product pages are titled for what they do, because a guide owns their "price in India" search.
    if (!["autocad", "adobe-creative-cloud-all-apps-teams"].includes(guide.slug)) expect(guide.seoTitle).toMatch(/India/);
    expect(guide.seoDescription, "seoDescription").toBeTruthy();
    expect(guide.seoDescription!.length).toBeGreaterThanOrEqual(150);
    expect(guide.seoDescription!.length).toBeLessThanOrEqual(160);
    expect(guide.h1).toBeTruthy();
    expect(guide.subheading).toBeTruthy();
    expect(guide.features!.length).toBeGreaterThanOrEqual(5);
  });

  it("has no duplicate titles, descriptions or H1s among them", () => {
    const unique = (values: Array<string | undefined>) => new Set(values).size === values.length;
    expect(unique(PLAIN_NAME_PRODUCTS.map((guide) => guide.seoTitle))).toBe(true);
    expect(unique(PLAIN_NAME_PRODUCTS.map((guide) => guide.seoDescription))).toBe(true);
    expect(unique(PLAIN_NAME_PRODUCTS.map((guide) => guide.h1))).toBe(true);
  });

  it("never types a rupee figure into the copy", () => {
    for (const guide of PLAIN_NAME_PRODUCTS) {
      const text = JSON.stringify(guide);
      expect(text, guide.slug).not.toMatch(/₹|Rs\.? ?\d|INR ?\d/);
    }
  });

  it("gives Personal and Family no price token, because the catalogue has no price for them", () => {
    for (const slug of ["microsoft-365-personal", "microsoft-365-family"]) {
      expect(JSON.stringify(PRODUCT_GUIDES[slug])).not.toMatch(/\{\{(price|gst|annual):/);
    }
  });
});

describe("the category pages", () => {
  it.each(PLAIN_NAME_CATEGORIES)("%s: title under 60, description 150-160, 5-8 FAQs, every product typed", (slug) => {
    const guide = CATEGORY_GUIDES[slug]!;
    expect(guide, slug).toBeTruthy();
    expect(guide.title.length).toBeLessThanOrEqual(60);
    expect(guide.description.length).toBeGreaterThanOrEqual(150);
    expect(guide.description.length).toBeLessThanOrEqual(160);
    expect(guide.faqs.length).toBeGreaterThanOrEqual(5);
    expect(guide.faqs.length).toBeLessThanOrEqual(8);
    expect(guide.products.length).toBeGreaterThan(0);
    for (const product of guide.products) expect(product.type, `${slug}/${product.slug}`).toBeTruthy();
  });

  it("has distinct titles", () => {
    const titles = PLAIN_NAME_CATEGORIES.map((slug) => CATEGORY_GUIDES[slug]!.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("sends every listed product back to a category page, CAD before architecture", () => {
    for (const slug of PLAIN_NAME_CATEGORIES) {
      for (const product of CATEGORY_GUIDES[slug]!.products) {
        expect(categoryPageFor(product.slug), product.slug).not.toBeNull();
      }
    }
    expect(categoryPageFor("autocad")?.href).toBe("/cad-software");
    expect(categoryPageFor("revit")?.href).toBe("/bim-software");
  });
});
