import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GOOGLE_BUSINESS_PROFILE_URL, GOOGLE_REVIEW_URL, googleReviewHref } from "@/lib/office-map";

describe("the /review page", () => {
  it("is kept out of search", async () => {
    const { generateMetadata } = await import("@/app/review/page");
    const metadata = await generateMetadata();
    expect(JSON.stringify(metadata.robots)).toMatch(/"index":false|noindex/i);
  });

  it("sends the customer to the business's Google review link", () => {
    expect(GOOGLE_REVIEW_URL).toBe("https://g.page/r/CabWioL1kTckEBM/review");
    expect(googleReviewHref()).toBe(GOOGLE_REVIEW_URL);
  });

  it("is a real Google review short link", () => {
    expect(GOOGLE_REVIEW_URL).toMatch(/^https:\/\/g\.page\/r\/[A-Za-z0-9_-]+\/review$/);
  });

  it("still has the business listing to fall back on", () => {
    expect(GOOGLE_BUSINESS_PROFILE_URL).toMatch(/^https:\/\/www\.google\.com\/maps/);
  });
});
