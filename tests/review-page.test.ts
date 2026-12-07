import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GOOGLE_BUSINESS_PROFILE_URL, GOOGLE_REVIEW_URL, googleReviewHref } from "@/lib/office-map";

describe("the /review page", () => {
  it("is kept out of search", async () => {
    const { metadata } = await import("@/app/review/page");
    expect(JSON.stringify(metadata.robots)).toMatch(/"index":false|noindex/i);
  });

  it("always has somewhere to send the customer", () => {
    expect(googleReviewHref()).toMatch(/^https:\/\//);
    if (GOOGLE_REVIEW_URL === "") expect(googleReviewHref()).toBe(GOOGLE_BUSINESS_PROFILE_URL);
    else expect(googleReviewHref()).toBe(GOOGLE_REVIEW_URL);
  });

  it("only accepts a real https link as the review address", () => {
    if (GOOGLE_REVIEW_URL !== "") expect(GOOGLE_REVIEW_URL).toMatch(/^https:\/\/(g\.page\/r\/|search\.google\.com\/local\/writereview\?placeid=)/);
  });
});
