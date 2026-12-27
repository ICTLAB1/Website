import { describe, expect, it } from "vitest";

import { UAE_PAGES } from "@/lib/content/uae";
import { appUrl } from "@/lib/env";
import { hreflangFor } from "@/lib/hreflang";

describe("UAE pages", () => {
  // The UAE copy is served at the unprefixed address on techzoid.ae, and paired with the Indian page of that address.
  const INDEXED = ["/ae", "/ae/microsoft-365"];

  it("pairs every indexed UAE page with its India page, with absolute addresses and x-default on India", () => {
    const india = appUrl();
    for (const page of Object.values(UAE_PAGES).filter((p) => INDEXED.includes(p.path))) {
      const twin = page.indiaPath;
      expect(hreflangFor(twin), twin).toEqual({
        "en-IN": twin === "/" ? india : `${india}${twin}`,
        "en-AE": twin === "/" ? "https://techzoid.ae" : `https://techzoid.ae${twin}`,
        "x-default": twin === "/" ? india : `${india}${twin}`,
      });
    }
  });

  it("declares no hreflang for the old /ae address on the Indian site", () => {
    for (const page of Object.values(UAE_PAGES)) {
      expect(hreflangFor(page.path), page.path).toBeUndefined();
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
