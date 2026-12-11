import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { LOCAL_PAGES } from "@/lib/content/local-pages";
import { PLANS_PAGES } from "@/lib/content/plans";
import { RESELLER_INDIA } from "@/lib/content/reseller-india";
import { BLOG_SNIPPETS } from "@/lib/content/blog-snippets";
import { composeSnippet, priceSnippet, priceTitle, SNIPPET_MAX } from "@/lib/catalogue/price-snippet";
import { fitDescription, fitTitle } from "@/lib/seo-copy";
import { SEO_POSTS } from "../prisma/content-migrations/seo-posts.generated";

const variant = (list: number, term: number | null = 12) => ({ listPriceMinor: list, salePriceMinor: null, gstRatePercent: 18, termMonths: term, seats: 1, name: "Annual commitment, billed yearly" });
const priced = (name: string, list: number) => ({ name, variants: [variant(list)] }) as never;

import { credentialFor } from "@/lib/catalogue/price-snippet";

describe("the credential in the trust line", () => {
  const confirmed = { partnerPublic: true, partnerConfirmedAt: new Date() };
  it("names the brand when the stored label does not", () => {
    expect(credentialFor({ slug: "microsoft", name: "Microsoft", partnerLabel: "Solutions Partner", ...confirmed })).toBe("Microsoft Solutions Partner");
    expect(credentialFor({ slug: "adobe", name: "Adobe", partnerLabel: "Adobe Certified Reseller", ...confirmed })).toBe("Adobe Certified Reseller");
  });
  it("is plain 'Autodesk reseller' for Autodesk and nothing for a brand with no designation", () => {
    expect(credentialFor({ slug: "autodesk", name: "Autodesk" })).toBe("Autodesk reseller");
    expect(credentialFor({ slug: "zoho", name: "Zoho" })).toBeNull();
    // A stored label that is only "Partner" is not printed: "Zoho Partner" names no designation.
    expect(credentialFor({ slug: "zoho", name: "Zoho", partnerLabel: "Partner", ...confirmed })).toBeNull();
  });
});

describe("every meta description is 120 to 160 characters and every title at most 60", () => {
  it("product descriptions, for names of any length, with and without a price or a partner", () => {
    const names = ["AutoCAD", "Microsoft 365 Business Standard", "Cisco Catalyst IR1800 Rugged Series Routers", "Microsoft Defender for Office 365 Plan 1", "Windows Server 2025 Remote Desktop Services Device CAL"];
    for (const name of names) {
      for (const product of [priced(name, 2_400_000), priced(name, 10_700_000), { name, variants: [] } as never]) {
        for (const credential of [null, "Microsoft Solutions Partner", "Adobe Certified Reseller"]) {
          for (const kind of ["software", "hardware"] as const) {
            const text = priceSnippet(product, name, kind, credential);
            expect(text.length, text).toBeGreaterThanOrEqual(120);
            expect(text.length, text).toBeLessThanOrEqual(160);
          }
        }
      }
    }
  });

  it("the snippet never exceeds 155 characters when the lead leaves room", () => {
    expect(composeSnippet("AutoCAD price in India: ₹1,07,000 /user/year + 18% GST.", "Autodesk Authorised Reseller", "Genuine licence, supplied in India.").length).toBeLessThanOrEqual(SNIPPET_MAX);
  });

  it("price titles open with the phrase, show the stored price when it fits, otherwise the year", () => {
    expect(priceTitle("Windows Server 2025 Standard", priced("x", 1_252_300))).toBe("Windows Server 2025 Standard Price: ₹12,523 + GST | TechZoid");
    const long = priceTitle("Microsoft 365 Business Standard", priced("x", 920_000));
    expect(long.length).toBeLessThanOrEqual(60);
    expect(priceTitle("Microsoft 365 Personal", { name: "x", variants: [] } as never)).toBe("Microsoft 365 Personal Price in India 2026 | TechZoid");
    for (const phrase of ["Office LTSC Professional Plus 2024", "Adobe Acrobat Standard for Teams", "Windows Server 2025 Datacenter"]) {
      for (const list of [1_000_00, 7_189_800, 21_500_000]) expect(priceTitle(phrase, priced("x", list)).length).toBeLessThanOrEqual(60);
    }
  });

  it("blog snippets: each lead plus its tail fits for realistic prices", () => {
    const price = { full: "₹1,07,000 /user/year + 18% GST", amount: "₹1,07,000" };
    for (const [slug, entry] of Object.entries(BLOG_SNIPPETS)) {
      const text = composeSnippet(entry.lead(entry.products.map(() => price)), null, "Genuine licences, supplied in India.");
      expect(text.length, slug).toBeGreaterThanOrEqual(120);
      expect(text.length, slug).toBeLessThanOrEqual(160);
      for (const title of entry.titles?.(entry.products.map(() => price)) ?? []) expect(fitTitle(title).length, title).toBeLessThanOrEqual(60);
    }
  });

  it("titles and descriptions written in the repository", () => {
    const seo = readdirSync("content/seo")
      .filter((file) => file.endsWith(".json") && !file.startsWith("_"))
      .map((file) => JSON.parse(readFileSync(path.join("content/seo", file), "utf8")) as { seoTitle?: string; seoDescription?: string });
    for (const entry of seo) {
      if (entry.seoTitle) expect(fitTitle(entry.seoTitle).length, entry.seoTitle).toBeLessThanOrEqual(60);
      if (entry.seoDescription) expect(entry.seoDescription.length, entry.seoDescription).toBeGreaterThanOrEqual(120);
      if (entry.seoDescription) expect(entry.seoDescription.length, entry.seoDescription).toBeLessThanOrEqual(160);
    }
    for (const page of [...Object.values(PLANS_PAGES), ...Object.values(LOCAL_PAGES), ...Object.values(RESELLER_INDIA)]) {
      expect(fitTitle(page.title).length, page.title).toBeLessThanOrEqual(60);
      expect(fitDescription(page.description, `/${page.slug}`).length, page.description).toBeGreaterThanOrEqual(120);
      expect(fitDescription(page.description, `/${page.slug}`).length, page.description).toBeLessThanOrEqual(160);
    }
    for (const post of SEO_POSTS) {
      expect(fitTitle(post.title).length, post.title).toBeLessThanOrEqual(60);
      const description = fitDescription(post.excerpt, `/blog/${post.slug}`);
      expect(description.length, post.slug).toBeGreaterThanOrEqual(120);
      expect(description.length, post.slug).toBeLessThanOrEqual(160);
    }
  });
});
