import { describe, expect, it } from "vitest";

import { UAE_DESCRIPTIONS } from "@/lib/content/uae-descriptions";
import { BANNED_IN_META, DESCRIPTION_MAX, DESCRIPTION_MIN, uaeDescription, uaeTitle } from "@/lib/uae-meta";

describe("UAE page titles", () => {
  it("never keeps a fragment of an Indian title", () => {
    const title = uaeTitle("Careers at TechZoid Technologies | Jobs in New Delhi", { path: "/careers" });
    expect(title).not.toMatch(BANNED_IN_META);
    expect(title).not.toMatch(/Jobs in New\b/);
    expect(title).not.toMatch(/Supplied to UAE/);
  });

  it("drops rupee prices from a title", () => {
    const title = uaeTitle("AutoCAD vs AutoCAD LT Price: ₹1,41,250 vs ₹30,000 | TechZoid", { path: "/blog/autocad-vs-autocad-lt" });
    expect(title).not.toMatch(BANNED_IN_META);
    expect(title).toMatch(/AutoCAD vs AutoCAD LT/);
  });

  it("fits the length a result can show", () => {
    const title = uaeTitle("Microsoft 365 Business Premium Licence Price, Plans and Comparison for Companies in India | TechZoid", {
      path: "/microsoft-365",
    });
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title).not.toMatch(BANNED_IN_META);
  });
});

describe("UAE page descriptions", () => {
  it("every written description is 140 to 160 characters and free of Indian wording", () => {
    for (const [path, text] of Object.entries(UAE_DESCRIPTIONS)) {
      expect(text.length, path).toBeGreaterThanOrEqual(DESCRIPTION_MIN);
      expect(text.length, path).toBeLessThanOrEqual(DESCRIPTION_MAX);
      expect(text, path).not.toMatch(BANNED_IN_META);
    }
  });

  it("does not append the same closing sentence to every page", () => {
    const text = uaeDescription("Compare Microsoft Teams, Google Meet and Zoom for Indian businesses. GST invoice. Get a quote.", {
      title: "Video Conferencing – Teams vs Meet vs Zoom",
      path: "/blog/teams-vs-google-meet-vs-zoom-for-business",
    });
    expect(text).not.toMatch(BANNED_IN_META);
    expect(text).not.toMatch(/Supplied to UAE and GCC businesses\. Get a quote today/);
    expect(text.length).toBeGreaterThanOrEqual(DESCRIPTION_MIN);
    expect(text.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });

  it("builds a clean description from a description that only made sense in India", () => {
    const text = uaeDescription("Buying business email in India: GST invoice, pricing in ₹ and Delhi support.", {
      title: "Business Email Hosting",
      path: "/some-new-page",
    });
    expect(text).not.toMatch(BANNED_IN_META);
  });
});
