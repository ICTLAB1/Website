import { describe, expect, it } from "vitest";

import { UAE_PAGES } from "@/lib/content/uae";
import { hreflangFor } from "@/lib/hreflang";

describe("UAE pages", () => {
  it("pairs every UAE page with its India page, both ways, with x-default on India", () => {
    for (const page of Object.values(UAE_PAGES)) {
      const fromUae = hreflangFor(page.path);
      const fromIndia = hreflangFor(page.indiaPath);
      expect(fromUae, page.path).toEqual({ "en-IN": page.indiaPath, "en-AE": page.path, "x-default": page.indiaPath });
      expect(fromIndia, page.indiaPath).toEqual(fromUae);
    }
  });

  it("keeps titles and descriptions inside search limits, and states AED and VAT in the FAQs", () => {
    for (const page of Object.values(UAE_PAGES)) {
      expect(page.title.length, page.path).toBeLessThanOrEqual(60);
      // The metadata builder tops short descriptions up; the two newest pages are written to length.
      if (/autocad|creative-cloud/.test(page.path)) expect(page.description.length, page.path).toBeGreaterThanOrEqual(140);
      expect(page.description.length, page.path).toBeLessThanOrEqual(160);
      expect(page.faqs.some((faq) => /AED/.test(faq.answer) && /VAT/.test(faq.answer)), page.path).toBe(true);
    }
  });

  it("says the UAE serves the GCC, and offers nothing for Saudi Arabia", () => {
    expect(JSON.stringify(UAE_PAGES.home)).toContain("We serve GCC customers from the UAE.");
    expect(JSON.stringify(UAE_PAGES)).not.toMatch(/saudi|riyadh|\bKSA\b/i);
  });
});
