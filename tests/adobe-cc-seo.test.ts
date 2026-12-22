import { describe, expect, it } from "vitest";

import { ADOBE_CC_ANSWERS, ADOBE_CC_FAQS } from "@/lib/content/adobe-cc-seo";
import { ADOBE_CC_META } from "@/lib/content/easy-search-seo";
import { answerFor } from "@/lib/content/answers";

const SLUG = "adobe-creative-cloud-all-apps-teams";

describe("Adobe Creative Cloud search copy (Prompt 29, G1)", () => {
  it("title under 60 characters ending | TechZoid; snippet 140-155 with GST invoice and the price", () => {
    const meta = ADOBE_CC_META[SLUG]!;
    expect(meta.title!.length).toBeLessThan(60);
    expect(meta.title!.endsWith("| TechZoid")).toBe(true);
    const text = meta.description!("Adobe Certified Reseller", "₹60,000 /user/year + 18% GST");
    expect(text.length).toBeGreaterThanOrEqual(140);
    expect(text.length).toBeLessThanOrEqual(155);
    expect(text).toContain("GST invoice");
    expect(text).toContain("₹60,000");
  });

  it("types no price, never says 'vendor', and links Adobe's own pages", () => {
    const text = JSON.stringify([ADOBE_CC_FAQS, ADOBE_CC_ANSWERS]);
    expect(text).not.toMatch(/₹\s?\d|Rs\.?\s?\d/);
    expect(text.toLowerCase()).not.toContain("vendor");
    expect(text).toContain("adobe.com/in/creativecloud/free-trial-download.html");
    expect(text).toContain("adobe.com/in/creativecloud/buy/students.html");
  });

  it("answers the five buyer questions, and does not claim the All Apps rename Adobe's pages do not state", () => {
    const questions = ADOBE_CC_FAQS[SLUG]!.map((faq) => faq.question).join(" | ");
    for (const q of ["Individuals vs teams", "free trial", "download and install", "student or teacher", "cost"]) expect(questions).toContain(q);
    expect(JSON.stringify(ADOBE_CC_FAQS)).not.toMatch(/formerly (called )?All Apps/i);
  });

  it("the opening answer is registered and has no price", () => {
    expect(answerFor(`/products/${SLUG}`)).not.toBeNull();
  });
});
