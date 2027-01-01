import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { PRICE_PAGES } from "@/lib/content/price-pages";
import { INDIA_WHATSAPP_DIGITS, isIndiaOnlyPath } from "@/lib/region";
import { whatsappNumber } from "@/lib/product-context";

/** The India enquiry work: the WhatsApp number, the four new price pages and the quick enquiry. */

describe("the Indian WhatsApp number", () => {
  it("is +91 97114 92098, in wa.me form", () => {
    expect(INDIA_WHATSAPP_DIGITS).toBe("919711492098");
    expect(whatsappNumber("+91 97114 92098")).toBe(INDIA_WHATSAPP_DIGITS);
  });

  it("is on every page of the Indian site, from the layout", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    expect(layout).toContain("<IndiaWhatsAppButton />");
    expect(layout).toContain("<WhatsAppButton />");
  });
});

describe("the price pages", () => {
  const pages = Object.values(PRICE_PAGES);

  it("are the four asked for", () => {
    expect(pages.map((page) => page.slug).sort()).toEqual([
      "coreldraw-price-in-india",
      "google-workspace-price-in-india",
      "microsoft-365-business-basic-price-in-india",
      "zoho-crm-price-in-india",
    ]);
  });

  it("type no price, discount, customer count or review: prices come from the catalogue", () => {
    for (const page of pages) {
      const text = JSON.stringify(page);
      expect(text, page.slug).not.toMatch(/₹|Rs\.?\s?\d|INR\s?\d/);
      expect(text, page.slug).not.toMatch(/\bdiscount|% off|\bsave\b|customers|\breviews?\b|\brated\b|\bvendor/i);
    }
  });

  it("are India pages, so the UAE site does not serve them", () => {
    for (const page of pages) expect(isIndiaOnlyPath(`/${page.slug}`), page.slug).toBe(true);
  });

  it("have a title under 65 characters and a description under 170", () => {
    for (const page of pages) {
      expect(page.title.length, page.slug).toBeLessThanOrEqual(65);
      expect(page.description.length, page.slug).toBeLessThanOrEqual(170);
    }
  });

  it("each have a route file", () => {
    for (const page of pages) {
      expect(() => readFileSync(`src/app/${page.slug}/page.tsx`, "utf8"), page.slug).not.toThrow();
    }
  });

  it("are in the sitemap", () => {
    expect(readFileSync("src/app/sitemap.ts", "utf8")).toContain("Object.keys(PRICE_PAGES)");
  });

  it("state the Google Workspace price as a quotation, because the catalogue holds none", () => {
    const text = JSON.stringify(PRICE_PAGES["google-workspace-price-in-india"]);
    expect(text).toContain("written quotation");
    expect(text).toContain("migration");
  });

  it("call TechZoid a Zoho partner with no level", () => {
    const text = JSON.stringify(PRICE_PAGES["zoho-crm-price-in-india"]);
    expect(text).toContain("Zoho partner");
    expect(text).not.toMatch(/gold|silver|platinum|premier|authori[sz]ed/i);
  });
});

describe("the quote forms", () => {
  it("no longer require a company name on any quote form", () => {
    for (const file of [
      "src/components/enquiry/bulk-quote-form.tsx",
      "src/components/enquiry/landing-enquiry-form.tsx",
      "src/components/enquiry/requirement-form.tsx",
    ]) {
      const source = readFileSync(file, "utf8");
      const at = source.indexOf('name="companyName"');
      const field = source.slice(source.lastIndexOf("<Field", at), source.indexOf("</Field>", at));
      expect(field, file).not.toMatch(/\brequired\b/);
    }
  });

  it("keep GSTIN optional", () => {
    const action = readFileSync("src/app/requirement/actions.ts", "utf8");
    expect(action).toMatch(/gstin: z\.string\(\)\.trim\(\)\.max\(15\)\.optional\(\)/);
  });

  it("the quick enquiry goes through the ordinary enquiry service, so the CRM hears of it", () => {
    const action = readFileSync("src/app/requirement/callback-action.ts", "utf8");
    expect(action).toContain("createRequirement(");
    const service = readFileSync("src/lib/requirement-service.ts", "utf8");
    expect(service).toContain("queueEnquiryForCrm");
    // No email address, so no acknowledgement is sent to an empty recipient.
    expect(service).toContain("if (!contact.contactEmail) return;");
  });
});
