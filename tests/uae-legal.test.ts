import { describe, expect, it } from "vitest";

import { LEGAL_ENTITY_NAME_TO_VERIFY, UAE_LEGAL } from "@/lib/content/uae-legal";

const text = (doc: (typeof UAE_LEGAL)[keyof typeof UAE_LEGAL]) =>
  [doc.title, doc.description, doc.h1, doc.intro, ...doc.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? [])])].join("\n");

describe("the UAE legal pages", () => {
  const docs = Object.values(UAE_LEGAL);

  it("cover terms, privacy, refunds and cancellation, delivery and cookies", () => {
    expect(docs.map((d) => d.path).sort()).toEqual(["/cookie-policy", "/delivery-policy", "/privacy", "/refund-policy", "/terms"]);
  });

  it("cite no Indian law and no Indian tax", () => {
    for (const doc of docs) {
      expect(text(doc), doc.path).not.toMatch(/Consumer Protection|E-Commerce\) Rules|\bGST|GSTIN|₹|\bINR\b|Digital Personal Data|\bDPDP|Information Technology Act|Companies Act/i);
    }
  });

  it("publish no unverified placeholder, registration number or licence number", () => {
    for (const doc of docs) {
      const body = text(doc);
      expect(body, doc.path).not.toContain(LEGAL_ENTITY_NAME_TO_VERIFY);
      expect(body, doc.path).not.toMatch(/\[VERIFY|TODO|TBC|lorem/i);
      expect(body, doc.path).not.toMatch(/\b\d{12,15}\b|licen[cs]e (no|number)\b/i);
    }
  });

  it("cite no UAE statute by number", () => {
    for (const doc of docs) expect(text(doc), doc.path).not.toMatch(/Federal (Decree|Law)|Decree-Law|No\.\s?\d+ of \d{4}/i);
  });

  it("keep the complaint timings as TechZoid's own commitment", () => {
    for (const key of ["terms", "refund", "delivery"] as const) {
      const body = text(UAE_LEGAL[key]);
      expect(body).toMatch(/48 hours/);
      expect(body).toMatch(/one month/);
      expect(body).toMatch(/not because any law requires it/);
    }
  });

  it("name UAE law as applied in Ajman and the courts of Ajman", () => {
    const body = text(UAE_LEGAL.terms);
    expect(body).toMatch(/laws of the United Arab Emirates as they apply in the Emirate of Ajman/);
    expect(body).toMatch(/competent courts of Ajman/);
  });

  it("do not say every digital product is non-refundable, or exclude legal remedies", () => {
    const body = text(UAE_LEGAL.refund);
    expect(body).toMatch(/cannot lawfully be limited/);
    expect(body).toMatch(/does not work through no fault of yours/);
    expect(body).not.toMatch(/all (digital )?(products|licences) are (non-refundable|final)/i);
  });
});
