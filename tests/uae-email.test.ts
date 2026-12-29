import { describe, expect, it } from "vitest";

import { renderAcknowledgementHtml, renderAcknowledgementText, type AckInput } from "@/lib/emails/acknowledgement-template";
import { UAE_ORIGIN } from "@/lib/region";

const input = (url: string): AckInput => ({
  kind: "enquiry",
  name: "Sam",
  reference: "ENQ-1",
  company: { name: "TechZoid", legalName: "TechZoid", tagline: "Tagline", url, logoUrl: `${url}/email-logo-light.png`, address: "Ajman" },
  contact: { email: "abhinav.jain@techzoid.ae", phone: null },
  credentials: [],
});

describe("the acknowledgement email", () => {
  it("describes the business without hardware or procurement on the UAE site", () => {
    const html = renderAcknowledgementHtml(input(UAE_ORIGIN));
    const text = renderAcknowledgementText(input(UAE_ORIGIN));
    for (const out of [html, text]) {
      expect(out).not.toMatch(/hardware|laptop|procurement/i);
      expect(out).toContain("techzoid.ae");
    }
    expect(html).toContain("One written quotation");
  });

  it("keeps the Indian wording on the Indian site", () => {
    const html = renderAcknowledgementHtml(input("https://techzoidtechnologies.com"));
    expect(html).toContain("IT hardware");
  });
});
