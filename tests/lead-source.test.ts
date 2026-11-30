import { describe, expect, it } from "vitest";

import { leadSourceOf } from "@/lib/attribution";
import { cleanTouch, labelForTouch, leadSource, leadSourceLines, parseTouchJson } from "@/lib/lead-source";

const label = (touch: Parameters<typeof labelForTouch>[0]) => leadSource(touch, undefined).label;

describe("lead source label", () => {
  it("Google Ads, with a mapped campaign ID", () => {
    expect(label({ utm_source: "google", utm_medium: "cpc", utm_campaign: "24179192156" })).toBe(
      "Google Ads – IN | Search | Licensing",
    );
  });
  it("Google Ads from a click ID alone", () => {
    expect(label({ gclid: "abc" })).toBe("Google Ads – (campaign not tagged)");
    expect(label({ gbraid: "abc", utm_campaign: "Spring" })).toBe("Google Ads – Spring");
  });
  it("Meta paid vs organic", () => {
    expect(label({ utm_source: "facebook", utm_medium: "paid_social", utm_campaign: "Offer" })).toBe("Meta Ads – Offer");
    expect(label({ utm_source: "instagram", utm_medium: "social" })).toBe("Facebook/Instagram (organic)");
    expect(label({ fbclid: "x" })).toBe("Facebook/Instagram (organic)");
  });
  it("Bing Ads", () => {
    expect(label({ msclkid: "x", utm_campaign: "Win" })).toBe("Bing Ads – Win");
    expect(label({ utm_source: "bing", utm_medium: "cpc" })).toBe("Bing Ads – (campaign not tagged)");
  });
  it("organic search", () => {
    expect(label({ referrer: "https://www.google.co.in/" })).toBe("Google search (organic)");
    expect(label({ referrer: "www.bing.com" })).toBe("Bing search (organic)");
  });
  it("AI assistants are not mistaken for Google search", () => {
    expect(label({ referrer: "https://gemini.google.com/app" })).toBe("AI assistant – gemini.google.com");
    expect(label({ referrer: "chatgpt.com" })).toBe("AI assistant – chatgpt.com");
    expect(label({ referrer: "www.perplexity.ai" })).toBe("AI assistant – perplexity.ai");
    expect(label({ referrer: "copilot.microsoft.com" })).toBe("AI assistant – copilot.microsoft.com");
  });
  it("LinkedIn and WhatsApp", () => {
    expect(label({ referrer: "www.linkedin.com" })).toBe("LinkedIn");
    expect(label({ utm_source: "linkedin", utm_medium: "social" })).toBe("LinkedIn");
    expect(label({ utm_source: "whatsapp" })).toBe("WhatsApp");
    expect(label({ referrer: "wa.me" })).toBe("WhatsApp");
  });
  it("other sites are referrals; nothing is direct", () => {
    expect(label({ referrer: "https://www.example.org/page" })).toBe("Referral – example.org");
    expect(label({ landing: "/" })).toBe("Direct / unknown");
    expect(label({})).toBe("Direct / unknown");
  });
  it("an unmapped numeric campaign shows the ID", () => {
    expect(label({ gclid: "x", utm_campaign: "999" })).toBe("Google Ads – 999");
  });
});

describe("first and last touch", () => {
  const first = { referrer: "www.google.com", landing: "/", at: Date.UTC(2026, 10, 24) };
  const last = { utm_source: "google", utm_medium: "cpc", utm_campaign: "24179192156", utm_term: "m365", landing: "/licensing" };

  it("shows the first visit only when it differs", () => {
    const source = leadSource(last, first);
    expect(leadSourceLines(source)).toEqual([
      "Lead source: Google Ads – IN | Search | Licensing",
      "Keyword: m365",
      "Landing page: /licensing",
      "First visit: Google search (organic), 24 Nov 2026",
    ]);
    expect(leadSourceLines(leadSource(first, first))).toEqual(["Lead source: Google search (organic)", "Landing page: /"]);
  });
  it("falls back to the first touch when the last says nothing", () => {
    expect(leadSource({ landing: "/x" }, first).label).toBe("Google search (organic)");
  });
});

describe("sanitising", () => {
  it("strips markup and caps at 200 characters", () => {
    const touch = cleanTouch({ utm_term: "<script>alert(1)</script>shoes", utm_source: "a".repeat(500), evil: "x" });
    expect(touch.utm_term).toBe("alert(1)shoes");
    expect(touch.utm_source).toHaveLength(200);
    expect(touch).not.toHaveProperty("evil");
  });
  it("unreadable first_touch is empty", () => {
    expect(parseTouchJson("{nope")).toEqual({});
  });
  it("end to end from submitted fields", () => {
    const out = leadSourceOf({ utm_source: "google", utm_medium: "cpc", utm_campaign: "24179192156", first_touch: JSON.stringify({ referrer: "bing.com" }) });
    expect(out.label).toBe("Google Ads – IN | Search | Licensing");
    expect(out.first?.label).toBe("Bing search (organic)");
  });
});
