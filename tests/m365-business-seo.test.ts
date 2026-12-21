import { describe, expect, it } from "vitest";

import { M365_BUSINESS_ANSWERS, M365_BUSINESS_FAQS, M365_BASIC_ANSWER, M365_STANDARD_ANSWER, M365_HUB_FAQS } from "@/lib/content/m365-business-seo";
import { M365_BUSINESS_META } from "@/lib/content/easy-search-seo";
import { answerFor } from "@/lib/content/answers";

const PRICES: Record<string, string> = {
  "microsoft-365-business-basic": "₹1,632 /user/year + 18% GST",
  "microsoft-365-business-premium": "₹17,568 /user/year + 18% GST",
  "microsoft-365-apps-for-business": "₹7,701 /user/year + 18% GST",
  "microsoft-office-home-and-business-2024": "₹21,499 + 18% GST",
  "microsoft-defender-for-business": "₹2,400 /user/year + 18% GST",
  "microsoft-365-business-standard-with-copilot": "₹18,768 /user/year + 18% GST",
  "microsoft-365-business-premium-with-copilot": "₹25,536 /user/year + 18% GST",
};

describe("Microsoft 365 Business search copy (Prompt 28)", () => {
  it.each(Object.keys(M365_BUSINESS_META))("%s: title under 60 characters ending | TechZoid, snippet 140-155 with GST invoice and the price", (slug) => {
    const meta = M365_BUSINESS_META[slug]!;
    expect(meta.title!.length).toBeLessThan(60);
    expect(meta.title!.endsWith("| TechZoid")).toBe(true);
    const text = meta.description!("Microsoft Solutions Partner", PRICES[slug]!);
    expect(text.length).toBeGreaterThanOrEqual(140);
    expect(text.length).toBeLessThanOrEqual(155);
    expect(text).toContain("GST invoice");
    expect(text).toContain(PRICES[slug]!.split(" ")[0]!);
  });

  it("states the partner wording exactly, and never says 'vendor'", () => {
    const text = JSON.stringify([M365_BUSINESS_ANSWERS, M365_BASIC_ANSWER, M365_STANDARD_ANSWER, M365_BUSINESS_FAQS, M365_HUB_FAQS]);
    expect(text).toContain("Microsoft Solutions Partner and CSP partner");
    expect(text.toLowerCase()).not.toContain("vendor");
  });

  it("types no price in any answer or question (prices are catalogue tokens)", () => {
    const text = JSON.stringify([M365_BUSINESS_ANSWERS, M365_BASIC_ANSWER, M365_STANDARD_ANSWER, M365_BUSINESS_FAQS, M365_HUB_FAQS]);
    expect(text).not.toMatch(/₹\s?\d|Rs\.?\s?\d/);
  });

  it("Business Basic names its old name; Standard answers Teams and Copilot; Premium answers Entra ID P1, Defender and Intune", () => {
    expect(M365_BASIC_ANSWER).toMatch(/previously called Office 365 Business Essentials/);
    const standard = M365_BUSINESS_FAQS["microsoft-365-business-standard"]!.map((faq) => faq.question);
    expect(standard).toContain("Does Microsoft 365 Business Standard include Teams?");
    expect(standard).toContain("Does Microsoft 365 Business Standard include Copilot?");
    expect(standard).toContain("How do I download the Microsoft 365 apps after buying?");
    const premium = M365_BUSINESS_FAQS["microsoft-365-business-premium"]!.map((faq) => faq.question).join(" | ");
    expect(premium).toMatch(/Entra ID P1/);
    expect(premium).toMatch(/Defender for Business or Defender for Endpoint/);
    expect(premium).toMatch(/Intune/);
    expect(M365_BUSINESS_FAQS["microsoft-365-apps-for-business"]!.map((faq) => faq.question)).toContain("How do I download the Microsoft 365 apps after buying?");
  });

  it("the Copilot answers link the Business Standard with Copilot page", () => {
    const answer = M365_BUSINESS_FAQS["microsoft-365-business-standard"]!.find((faq) => /Copilot/.test(faq.question))!.answer;
    expect(answer).toContain("/products/microsoft-365-business-standard-with-copilot");
    expect(answer.toLowerCase()).toContain("paid add-on");
  });

  it("the opening answers are registered for the pages that had none", () => {
    for (const path of Object.keys(M365_BUSINESS_ANSWERS)) expect(answerFor(path)).not.toBeNull();
    expect(answerFor("/products/microsoft-365-business-basic")!.answer).toBe(M365_BASIC_ANSWER);
    expect(answerFor("/products/microsoft-365-business-standard")!.answer).toBe(M365_STANDARD_ANSWER);
  });
});
