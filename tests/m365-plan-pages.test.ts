import { describe, expect, it } from "vitest";

import { isM365Guide, isM365Product } from "@/components/marketing/m365-plans-link";
import { PLANS_PAGES } from "@/lib/content/plans";

describe("the Microsoft 365 plans and prices page", () => {
  const page = PLANS_PAGES["microsoft-365-business-plans-and-pricing"]!;

  it("is titled as a comparison page, not as the price-in-India page, under 60 characters", () => {
    expect(page.title).toBe("Compare Microsoft 365 Business Plans | TechZoid");
    expect(page.title.length).toBeLessThan(60);
    expect(page.h1).toBe("Compare Microsoft 365 Business plans");
  });

  it("has ten buyer questions (the Business-versus-Enterprise and free-trial answers first) and four 'which plan' sections", () => {
    expect(page.faqs).toHaveLength(10);
    expect(page.faqs[0]!.question).toMatch(/Business and Enterprise/);
    expect(page.faqs[1]!.question).toMatch(/free trial/i);
    expect(page.choose).toHaveLength(4);
  });

  it("types no price and states no mailbox size", () => {
    const text = JSON.stringify([page.faqs, page.choose, page.intro]);
    expect(text).not.toMatch(/₹\s?\d|Rs\.?\s?\d/);
    expect(text).not.toMatch(/\d+ ?GB mailbox|mailbox size/i);
  });
});

describe("where the plans page is linked from", () => {
  it.each(["microsoft-365-business-basic", "microsoft-365-e3", "microsoft-365-copilot", "office-365-e1"])(
    "the %s product page",
    (slug) => expect(isM365Product(slug)).toBe(true),
  );
  it.each(["windows-11-pro-upgrade", "autocad", "adobe-photoshop-teams"])("not the %s product page", (slug) =>
    expect(isM365Product(slug)).toBe(false),
  );
  it.each([
    "what-is-microsoft-365-plans-apps-price-india",
    "microsoft-365-business-basic-price-in-india",
    "microsoft-office-ltsc-2024-vs-microsoft-365",
    "what-a-microsoft-csp-reseller-does-and-how-to-choose-one",
  ])("the %s guide", (slug) => expect(isM365Guide(slug)).toBe(true));
  it("not an Autodesk guide", () => expect(isM365Guide("autocad-vs-autocad-lt")).toBe(false));
});
