import { describe, expect, it } from "vitest";

import { replacePriceTables } from "../prisma/content-migrations/2026-12-consolidate-price-pages";
import { PRODUCT_GUIDES } from "@/lib/content/guides";
import { SEARCH_META } from "@/lib/content/easy-search-seo";

const SENTENCE = "See the [AutoCAD price in India](/products/autocad) page.";

describe("replacePriceTables", () => {
  const body = [
    "Intro paragraph.",
    "",
    "| Plan | Price (excl. GST) |",
    "| --- | --- |",
    "| AutoCAD | {{price:autocad}} |",
    "",
    "A table with no price stays.",
    "",
    "| A | B |",
    "| --- | --- |",
    "| 1 | 2 |",
  ].join("\n");

  it("swaps a table that carries a price token for one sentence, and leaves other tables", () => {
    const out = replacePriceTables(body, SENTENCE)!;
    expect(out).toContain(`**${SENTENCE}**`);
    expect(out).not.toContain("{{price:autocad}}");
    expect(out).toContain("| A | B |");
    expect(out).toContain("Intro paragraph.");
  });

  it("does nothing when run twice, or when there is no price table", () => {
    const once = replacePriceTables(body, SENTENCE)!;
    expect(replacePriceTables(once, SENTENCE)).toBeNull();
    expect(replacePriceTables("No tables here.", SENTENCE)).toBeNull();
  });
});

const PRICE_PAGES = ["autocad", "autocad-lt", "revit", "microsoft-365-business-basic", "microsoft-365-business-standard", "microsoft-365-personal"];

describe("the six price-search product pages", () => {
  it.each(PRICE_PAGES)("%s: price title, 'price in India' H1, six FAQs, only its own", (slug) => {
    const guide = PRODUCT_GUIDES[slug]!;
    // Titles end "Price in India"; the Microsoft 365 plan pages drop the year so the title stays the plan name plus the search.
    // AutoCAD's "price in India" search is owned by the guide, so its product page is titled for the quote instead.
    // Prompt 26 rewrote the title, H1 and FAQ list of these pages for the searches they target
    // (see tests/easy-search-pages.test.ts); the rules below are for the rest.
    const rewritten = slug in SEARCH_META;
    if (!rewritten) {
      expect(guide.seoTitle).toMatch(/Price in India/);
      expect(guide.h1).toMatch(/price in India$/);
    }
    expect(guide.seoTitle!.length).toBeLessThanOrEqual(60);
    expect(guide.ownFaqsOnly).toBe(true);
    if (["autocad", "autocad-lt", "revit", "microsoft-365-business-standard"].includes(slug)) {
      // Prompt 29 part H1 added three buying questions (online or Mac, the toolsets, students) to AutoCAD.
      // Prompt 29 part H2 added one more to AutoCAD (older versions) and two to AutoCAD LT.
      const expected: Record<string, number> = { autocad: 10, "autocad-lt": 9, revit: 8 };
      expect(guide.faqs).toHaveLength(expected[slug] ?? 6);
      expect(guide.faqs.map((faq) => faq.question)).toContain("Can I pay monthly?");
      expect(guide.faqs.map((faq) => faq.question.toLowerCase()).some((q) => q.includes("gst invoice"))).toBe(true);
    }
  });

  it("opens the priced pages with the yearly price, the monthly price and the GST-inclusive price", () => {
    for (const slug of PRICE_PAGES.filter((s) => s !== "microsoft-365-personal")) {
      const opening = PRODUCT_GUIDES[slug]!.intro.split("\n\n")[0]!;
      expect(opening, slug).toContain(`{{annual:${slug}}}`);
      expect(opening, slug).toContain(`{{gst:${slug}}}`);
    }
  });

  it("gives Personal no price at all: it says price on request", () => {
    const guide = PRODUCT_GUIDES["microsoft-365-personal"]!;
    expect(JSON.stringify(guide)).not.toMatch(/\{\{(price|gst|annual):/);
    expect(guide.intro).toMatch(/priced on request/i);
  });

  it("asks the questions people search for", () => {
    const questions = (slug: string) => PRODUCT_GUIDES[slug]!.faqs.map((faq) => faq.question);
    expect(questions("autocad")).toEqual(expect.arrayContaining(["Is AutoCAD free?", "Can I buy AutoCAD for lifetime?", "What is the difference between AutoCAD and AutoCAD LT?"]));
    expect(questions("microsoft-365-business-basic")).toContain("How much does Microsoft 365 Business Basic cost in India?");
  });

  it("has no two of the six sharing a title, description or H1", () => {
    for (const key of ["seoTitle", "seoDescription", "h1"] as const) {
      const values = PRICE_PAGES.map((slug) => PRODUCT_GUIDES[slug]![key]);
      expect(new Set(values).size).toBe(values.length);
    }
  });
});

describe("AutoCAD buying section (Prompt 29, part H1)", () => {
  const guide = PRODUCT_GUIDES["autocad"]!;

  it("explains the three buying steps in the way TechZoid sells", () => {
    expect(guide.howToBuy?.heading).toBe("How to buy AutoCAD from TechZoid");
    const body = guide.howToBuy!.body;
    expect(body).toMatch(/quotation/);
    expect(body).toMatch(/GST invoice/);
    expect(body).toMatch(/Autodesk account/);
    expect(body).not.toMatch(/₹|\d,\d{3}/);
  });

  it("answers the online/Mac, toolset and student questions without a price", () => {
    const questions = guide.faqs.map((faq) => faq.question);
    expect(questions).toContain("Is AutoCAD available online or on Mac?");
    expect(questions).toContain("Are AutoCAD Electrical, Mechanical, MEP, Map 3D and Plant 3D included?");
    expect(questions.some((q) => /student/i.test(q))).toBe(true);
  });
});

describe("AutoCAD LT and older versions (Prompt 29, part H2)", () => {
  it("adds the older-versions question to AutoCAD and the buying section and questions to AutoCAD LT", () => {
    expect(PRODUCT_GUIDES["autocad"]!.faqs.map((faq) => faq.question)).toContain("Can I use AutoCAD 2026 or an older version?");
    const lt = PRODUCT_GUIDES["autocad-lt"]!;
    expect(lt.howToBuy?.heading).toBe("How to buy AutoCAD LT from TechZoid");
    expect(lt.faqs.map((faq) => faq.question)).toContain("Where can I buy AutoCAD LT?");
    expect(lt.howToBuy!.body).not.toMatch(/₹|\d,\d{3}/);
  });
});

describe("AutoCAD LT Mac and older versions (Prompt 29, H3 follow-up)", () => {
  const lt = PRODUCT_GUIDES["autocad-lt"]!;
  it("answers the Mac question and states the current-plus-three rule", () => {
    const mac = lt.faqs.find((faq) => faq.question === "Does AutoCAD LT work on Mac?");
    expect(mac?.answer).toMatch(/Windows and macOS/);
    expect(mac?.answer).toMatch(/web and mobile/);
    const older = lt.faqs.find((faq) => /2026, 2025, 2024/.test(faq.question))!;
    expect(older.answer).toMatch(/current version plus three previous versions/);
    expect(older.answer).toMatch(/do not sell old versions separately/);
  });
});

describe("Revit, Revit LT and Civil 3D buying questions (Prompt 29, part H4)", () => {
  const has = (slug: string, question: string) => PRODUCT_GUIDES[slug]!.faqs.some((faq) => faq.question === question);
  it("adds the download, combined-purchase, suite and Civil 3D buying questions", () => {
    expect(has("revit", "How do I download Revit after buying?")).toBe(true);
    expect(has("revit", "Can I buy AutoCAD and Revit together?")).toBe(true);
    expect(has("autodesk-revit-lt", "Where can I buy the AutoCAD Revit LT Suite?")).toBe(true);
    expect(has("autodesk-civil-3d", "Can I buy AutoCAD Civil 3D from TechZoid?")).toBe(true);
  });
  it("links the download answer to Autodesk's account page and adds no price", () => {
    const answer = PRODUCT_GUIDES["revit"]!.faqs.find((faq) => faq.question === "How do I download Revit after buying?")!.answer;
    expect(answer).toContain("manage.autodesk.com");
    expect(answer).not.toMatch(/₹|\d,\d{3}/);
  });
});
