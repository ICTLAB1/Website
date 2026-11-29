import { describe, expect, it } from "vitest";
import { approvalBlockers, assessRisk, checklistFor } from "@/lib/reseller/compliance";
import { domainMismatch, officialEmailVerdict } from "@/lib/reseller/email-policy";
import { checkTaxId } from "@/lib/reseller/tax-id";

const base = { country: "GB", entityType: "Private limited company", website: "https://acme.co.uk", contactEmail: "it@acme.co.uk", yearsInBusiness: 8, billingCurrency: "USD", owners: [{ name: "A", country: "GB", percent: 100 }] };

describe("official email", () => {
  it("refuses webmail and disposable addresses, accepts a company domain", () => {
    expect(officialEmailVerdict("a@gmail.com").ok).toBe(false);
    expect(officialEmailVerdict("a@mailinator.com").ok).toBe(false);
    expect(officialEmailVerdict("a@acme.co.uk").ok).toBe(true);
  });
  it("flags a domain that does not match the website, tolerating subdomains", () => {
    expect(domainMismatch("a@acme.co.uk", "https://www.acme.co.uk")).toBe(false);
    expect(domainMismatch("a@mail.acme.co.uk", "https://acme.co.uk")).toBe(false);
    expect(domainMismatch("a@other.com", "https://acme.co.uk")).toBe(true);
  });
});

describe("tax number formats", () => {
  it("checks known countries", () => {
    expect(checkTaxId("AE", "100123456700003").ok).toBe(true);
    expect(checkTaxId("AE", "1234").ok).toBe(false);
    expect(checkTaxId("GB", "GB123456789").ok).toBe(true);
    expect(checkTaxId("DE", "DE123456789").ok).toBe(true);
    expect(checkTaxId("DE", "123456789").ok).toBe(false);
    expect(checkTaxId("US", "12-3456789").ok).toBe(true);
  });
  it("validates the Australian ABN checksum", () => {
    expect(checkTaxId("AU", "51 824 753 556").ok).toBe(true);
    expect(checkTaxId("AU", "51 824 753 557").ok).toBe(false);
  });
  it("says when it does not know a country's format", () => {
    expect(checkTaxId("BR", "12.345.678/0001-95")).toEqual({ ok: true, known: false });
  });
});

describe("risk rating", () => {
  it("rates a plain, established applicant low", () => expect(assessRisk(base).level).toBe("LOW"));
  it("blocks a comprehensively sanctioned country", () => expect(assessRisk({ ...base, country: "IR" }).level).toBe("BLOCKED"));
  it("rates a high-risk jurisdiction, or a PEP with a missing website, high", () => {
    expect(assessRisk({ ...base, country: "RU" }).level).toBe("HIGH");
    expect(assessRisk({ ...base, pepDeclared: true, website: null }).level).toBe("HIGH");
  });
  it("adds weight for an owner connected to a high-risk country and for unaccounted ownership", () => {
    const r = assessRisk({ ...base, owners: [{ name: "B", country: "RU", percent: 30 }] });
    expect(r.level).toBe("HIGH");
    expect(r.reasons.join(" ")).toMatch(/owner/i);
  });
});

describe("the checklist", () => {
  it("is longer for a high-risk applicant and includes a director sign-off", () => {
    expect(checklistFor("GB", "HIGH").map((i) => i.key)).toEqual(expect.arrayContaining(["BANK", "DIRECTOR", "MICROSOFT"]));
    expect(checklistFor("IN", "LOW").map((i) => i.key)).not.toContain("DIRECTOR");
  });
  it("blocks approval until every item passes, and a not-applicable needs a reason", () => {
    const items = checklistFor("IN", "LOW");
    const risk = assessRisk({ ...base, country: "IN", billingCurrency: "INR" });
    expect(approvalBlockers(items, [], risk).length).toBe(items.length);
    const all = items.map((i) => ({ key: i.key, status: "PASSED" as const }));
    expect(approvalBlockers(items, all, risk)).toEqual([]);
    expect(approvalBlockers(items, [...all.filter((r) => r.key !== "REGISTRY"), { key: "REGISTRY", status: "NOT_APPLICABLE" }], risk)).toHaveLength(1);
    expect(approvalBlockers(items, [...all.filter((r) => r.key !== "SANCTIONS"), { key: "SANCTIONS", status: "FAILED", note: "match" }], risk).join(" ")).toMatch(/failed/);
  });
  it("never allows a blocked country", () => expect(approvalBlockers([], [], { level: "BLOCKED", score: 99, reasons: [] })).toHaveLength(1));
});
