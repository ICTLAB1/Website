import { describe, expect, it } from "vitest";
import { acknowledgementSubject, renderAcknowledgementHtml, renderAcknowledgementText, type AckInput } from "@/lib/emails/acknowledgement-template";

const base: AckInput = {
  kind: "requirement",
  name: "Priya Sharma",
  reference: "REQ-2026-ABC123",
  lines: [{ name: "Microsoft 365 <Business> Premium", sku: "MS-1", quantity: 40 }],
  details: [["Organisation", "Northwind & Co"], ["Location", null]],
  company: { name: "TechZoid", legalName: "ICT Lab Pvt Ltd", tagline: "One procurement partner.", url: "https://example.com", logoUrl: null, address: null },
  contact: { email: "sales@example.com", phone: null },
  credentials: ["ISO 9001:2015"],
};

describe("acknowledgement email", () => {
  it("promises a reply within one working day by default, in both forms", () => {
    expect(renderAcknowledgementHtml(base)).toContain("Within one working day");
    expect(renderAcknowledgementText(base)).toContain("within one working day");
  });
  it("takes the promise from one parameter", () => {
    expect(renderAcknowledgementHtml({ ...base, replyWithinHours: 4 })).toContain("Within 4 hours");
  });
  it("greets by first name and shows the reference", () => {
    const html = renderAcknowledgementHtml(base);
    expect(html).toContain("Thank you, Priya.");
    expect(html).toContain("REQ-2026-ABC123");
  });
  it("escapes everything a visitor typed", () => {
    const html = renderAcknowledgementHtml({ ...base, message: "<script>alert(1)</script>", name: "<b>Eve</b>" });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Eve</b>");
    expect(html).toContain("Microsoft 365 &lt;Business&gt; Premium");
    expect(html).toContain("Northwind &amp; Co");
  });
  it("leaves out what it was not given", () => {
    const html = renderAcknowledgementHtml(base);
    expect(html).not.toContain("tel:");
    expect(html).not.toContain("Follow this in your account");
    expect(renderAcknowledgementHtml({ ...base, trackUrl: "https://example.com/a" })).toContain("Follow this in your account");
  });
  it("keeps the existing subjects", () => {
    expect(acknowledgementSubject("enquiry", "R1")).toBe("We have received your enquiry (R1)");
    expect(acknowledgementSubject("requirement", "R1")).toBe("We have received your requirement (R1)");
    expect(acknowledgementSubject("message", "R1")).toBe("We have received your message (R1)");
  });
});
