import { describe, expect, it } from "vitest";

import { UAE_PAGES } from "@/lib/content/uae";
import { fitDescription } from "@/lib/seo-copy";
import { uaeHostCopy, uaeHostText, uaePricedCopy } from "@/lib/uae-wording";

describe("techzoid.ae search descriptions", () => {
  it("never close an authored UAE page with India or GST wording", () => {
    for (const page of Object.values(UAE_PAGES)) {
      const description = fitDescription(page.description, page.path);
      expect(description).not.toMatch(/GST|India|INR|Delhi/);
      expect(description.length).toBeLessThanOrEqual(160);
    }
  });

  it("still closes an Indian page with the GST invoice line", () => {
    expect(fitDescription("Microsoft 365 Business Standard licences.", "/products/x")).toMatch(/GST invoice/);
  });
});

describe("techzoid.ae page copy", () => {
  it("drops the sentences addressed to Indian buyers", () => {
    const copy = uaeHostCopy(uaePricedCopy(UAE_PAGES.home));
    const text = [...copy.intro, ...copy.faqs.map((faq) => faq.answer)].join(" ");
    expect(text).not.toMatch(/buyers in India|rupee|GST/i);
    // The head office stays: it is true, and it is on purpose.
    expect(text).toMatch(/head office in New Delhi, India/);
  });

  it("leaves text with nothing Indian untouched", () => {
    expect(uaeHostText("We quote in AED. VAT is shown separately.")).toBe("We quote in AED. VAT is shown separately.");
  });
});
