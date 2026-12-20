import { describe, expect, it } from "vitest";

import { stripYear } from "../prisma/content-migrations/2026-12-no-year-in-titles";
import { rewriteWarrantyList } from "../prisma/content-migrations/2026-12-warranty-options-wording";
import { fitTitle } from "@/lib/seo-copy";
import { BLOG_META_TITLES } from "@/lib/content/blog-snippets";

describe("audit part A", () => {
  it("never cuts a title in the middle of a phrase", () => {
    expect(fitTitle("What is a digital licence, and how is it different from a product key?")).toBe("What is a digital licence | TechZoid");
    for (const t of ["How to choose business laptops for a growing company in India and what to ask", "Windows Server licensing explained for small offices and what it covers in India"]) {
      expect(fitTitle(t)).not.toMatch(/\s(and|or|from|of|for|to|with|how|is|it|what)(\s\|\sTechZoid)?$/i);
    }
  });
  it("gives the digital licence article its own complete title", () => {
    const title = BLOG_META_TITLES["what-is-a-digital-licence"]!;
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.endsWith("| TechZoid")).toBe(true);
  });
  it("takes the year out of titles but keeps version years", () => {
    expect(stripYear("Business Email Hosting in India: What It Is and How to Choose (2026)")).toBe("Business Email Hosting in India: What It Is and How to Choose");
    expect(stripYear("How to Choose an Autodesk Reseller in India (2026 Checklist)")).toBe("How to Choose an Autodesk Reseller in India (Checklist)");
    expect(stripYear("AutoCAD vs AutoCAD LT: Which Should You Buy in 2026?")).toBe("AutoCAD vs AutoCAD LT: Which Should You Buy?");
    expect(stripYear("Zoho Workplace Price in India 2026 – Plans, Costing & How Pricing Works")).toBe("Zoho Workplace Price in India – Plans, Costing & How Pricing Works");
    expect(stripYear("Windows Server 2025 Core Licence Price")).toBe("Windows Server 2025 Core Licence Price");
  });
  it("words warranty years as options, smallest first", () => {
    expect(rewriteWarrantyList("Warranty: 3 years, 1 year. It belongs")).toBe("Warranty options: 1 or 3 years. It belongs");
    expect(rewriteWarrantyList("Warranty: 5 years, 1 year, 3 years.")).toBe("Warranty options: 1, 3 or 5 years.");
    expect(rewriteWarrantyList("Warranty: 3 years onsite, 1 year.")).toBe("Warranty: 3 years onsite, 1 year.");
  });
});
