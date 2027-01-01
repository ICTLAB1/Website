import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

import { COMPARISONS } from "@/lib/content/comparisons";
import { LICENCE_CHECKS } from "@/lib/content/genuine-licences";
import { chatIsOpen } from "@/lib/chat-hours";
import { parseGoogleResponse } from "@/lib/google-reviews";
import {
  RAZORPAY_MAX_ORDER_MINOR,
  razorpayEligible,
  razorpayEnabled,
  verifyRazorpaySignature,
} from "@/lib/payments/razorpay";
import { RESOURCES } from "@/lib/admin/resources";
import { googleRatingLabel, sinceLabel } from "@/lib/trust";

const read = (file: string) => readFileSync(file, "utf8");

describe("Google rating", () => {
  it("words the badge as asked", () => {
    expect(googleRatingLabel(4.6, 24)).toBe("★ 4.6 on Google · 24 reviews");
  });
  it("reads live figures with attribution, and drops reviews that are incomplete", () => {
    const parsed = parseGoogleResponse({
      rating: 4.6,
      userRatingCount: 24,
      reviews: [
        {
          rating: 5,
          text: { text: "Good." },
          authorAttribution: {
            displayName: "A",
            uri: "https://maps.google.com/x",
          },
          relativePublishTimeDescription: "a month ago",
        },
        {
          rating: 5,
          text: { text: "" },
          authorAttribution: { displayName: "B" },
        },
      ],
    });
    expect(parsed?.count).toBe(24);
    expect(parsed?.reviews).toHaveLength(1);
    expect(parsed?.reviews[0]).toMatchObject({
      author: "A",
      when: "a month ago",
    });
    expect(parseGoogleResponse({})).toBeNull();
  });
  it("takes its key from the environment and writes no structured data", () => {
    const lib = read("src/lib/google-reviews.ts");
    expect(lib).toContain("process.env.GOOGLE_PLACES_API_KEY");
    expect(lib).toContain("GOOGLE_PLACE_ID");
    expect(lib).toContain("revalidate: ONE_DAY");
    for (const file of [
      "src/components/trust/google-rating-badge.tsx",
      "src/components/trust/google-reviews-section.tsx",
      "src/lib/google-reviews.ts",
    ]) {
      expect(read(file), file).not.toMatch(
        /aggregateRating|ratingValue|"@type"|JsonLd/,
      );
    }
    expect(read("src/lib/office-map.ts")).toContain(
      "place_id:${GOOGLE_PLACE_ID}",
    );
    expect(read("src/lib/office-map.ts")).toContain(
      '"ChIJPz614eADDTkRptaKgvWRNyQ"',
    );
  });
  it("is shown on the home page, product pages and footer, and stays off the UAE site", () => {
    expect(read("src/components/home/home-page.tsx")).toContain(
      "GoogleRatingBadge",
    );
    expect(read("src/components/pricing/price-trust-strip.tsx")).toContain(
      "GoogleRatingBadge",
    );
    expect(read("src/components/layout/footer.tsx")).toContain(
      "GoogleRatingBadge",
    );
    expect(read("src/components/layout/footer.tsx")).toContain(
      "Review us on Google",
    );
    expect(read("src/components/trust/google-rating-badge.tsx")).toContain(
      "isUae",
    );
    expect(read("src/lib/emails/order-emails.ts")).toContain(
      "Review us on Google",
    );
  });
});

describe("hidden until data exists", () => {
  it("the since line, team and case studies render nothing without data", () => {
    expect(sinceLabel(null)).toBeNull();
    expect(sinceLabel(2021)).toBe("Since 2021");
    expect(read("src/components/trust/team-section.tsx")).toContain(
      "team.length === 0) return null",
    );
    expect(read("src/app/case-studies/page.tsx")).toContain(
      "studies.length === 0) notFound()",
    );
    expect(read("src/components/trust/google-rating-badge.tsx")).toContain(
      "rating == null || count == null",
    );
  });
  it("team and case studies are admin-managed, and a case study needs permission to publish", () => {
    expect(RESOURCES.team.fields.map((f) => f.name)).toEqual(
      expect.arrayContaining([
        "firstName",
        "role",
        "certifications",
        "photoUrl",
        "published",
      ]),
    );
    expect(RESOURCES.team.fields.map((f) => f.name)).not.toContain("lastName");
    expect(RESOURCES.caseStudies.fields.map((f) => f.name)).toEqual(
      expect.arrayContaining([
        "problem",
        "supplied",
        "result",
        "industry",
        "consentOn",
      ]),
    );
    expect(read("src/app/admin/resource-actions.ts")).toContain(
      'config.key === "caseStudies"',
    );
    expect(read("src/lib/queries/trust.ts")).toContain(
      "consentOn: { not: null }",
    );
  });
  it("never names the Managing Director in the team section", () => {
    expect(read("src/components/trust/team-section.tsx")).not.toMatch(
      /director/i,
    );
  });
  it("customer logos need the permission flag as well as published", () => {
    expect(read("src/lib/client-logo.ts")).toContain(
      "client.published && client.permissionReceived",
    );
    expect(read("src/components/trust/home-proof.tsx")).toContain(
      "publishedClientLogos",
    );
  });
});

describe("genuine licences page", () => {
  it("links only to the publishers' own help pages", () => {
    const hosts = new Set(
      LICENCE_CHECKS.flatMap((c) =>
        c.links.map((l) => new URL(l.href).hostname),
      ),
    );
    expect([...hosts].sort()).toEqual([
      "helpx.adobe.com",
      "learn.microsoft.com",
      "www.autodesk.com",
    ]);
    expect(LICENCE_CHECKS.map((c) => c.id)).toEqual([
      "microsoft-365",
      "microsoft-volume-licensing",
      "adobe",
      "autodesk",
    ]);
  });
  it("is linked from the footer, the product pages and the quote forms", () => {
    for (const file of [
      "src/components/layout/footer.tsx",
      "src/components/pricing/price-trust-strip.tsx",
      "src/components/enquiry/bulk-quote-form.tsx",
      "src/components/enquiry/requirement-form.tsx",
    ]) {
      expect(read(file), file).toContain("/genuine-licences");
    }
  });
});

describe("chat hours (India time, Monday to Saturday, 10:00 to 19:00)", () => {
  it("opens and closes at the right moments", () => {
    expect(chatIsOpen(new Date("2027-01-04T04:29:00Z"))).toBe(false); // Mon 09:59 IST
    expect(chatIsOpen(new Date("2027-01-04T04:30:00Z"))).toBe(true); // Mon 10:00 IST
    expect(chatIsOpen(new Date("2027-01-04T13:29:00Z"))).toBe(true); // Mon 18:59 IST
    expect(chatIsOpen(new Date("2027-01-04T13:30:00Z"))).toBe(false); // Mon 19:00 IST
    expect(chatIsOpen(new Date("2027-01-09T08:00:00Z"))).toBe(true); // Sat 13:30 IST
    expect(chatIsOpen(new Date("2027-01-10T08:00:00Z"))).toBe(false); // Sun
  });
  it("saves each question as an enquiry and uses no outside chat service", () => {
    const action = read("src/app/requirement/chat-action.ts");
    expect(action).toContain("createRequirement");
    expect(read("src/lib/requirement-service.ts")).toContain(
      "queueEnquiryForCrm",
    );
    expect(read("src/components/chat/site-chat.tsx")).toContain(
      "next working day",
    );
    expect(read("src/components/chat/site-chat.tsx")).toContain("wa.me");
  });
});

describe("comparison tables", () => {
  it("cover the five comparisons, state no typed price, and end each column with Get this plan", () => {
    expect(Object.keys(COMPARISONS)).toHaveLength(5);
    for (const page of Object.values(COMPARISONS)) {
      expect(JSON.stringify(page), page.slug).not.toMatch(/₹|\bRs\b|\d,\d{3}/);
      expect(page.products.length).toBeGreaterThanOrEqual(2);
    }
    expect(read("src/components/marketing/comparison-page.tsx")).toContain(
      "GetThisPlan",
    );
    expect(read("src/components/marketing/comparison-page.tsx")).toContain(
      "Get today's price",
    );
  });
});

describe("Razorpay is prepared and off", () => {
  it("is disabled unless switched on with keys, and only for one licence under ₹25,000", () => {
    expect(razorpayEnabled({} as unknown as NodeJS.ProcessEnv)).toBe(false);
    expect(
      razorpayEnabled({
        RAZORPAY_CHECKOUT_ENABLED: "true",
      } as unknown as NodeJS.ProcessEnv),
    ).toBe(false);
    expect(
      razorpayEnabled({
        RAZORPAY_CHECKOUT_ENABLED: "true",
        RAZORPAY_KEY_ID: "a",
        RAZORPAY_KEY_SECRET: "b",
      } as unknown as NodeJS.ProcessEnv),
    ).toBe(true);
    expect(
      razorpayEligible({
        licences: 1,
        totalMinor: RAZORPAY_MAX_ORDER_MINOR - 1,
      }),
    ).toBe(true);
    expect(
      razorpayEligible({ licences: 1, totalMinor: RAZORPAY_MAX_ORDER_MINOR }),
    ).toBe(false);
    expect(razorpayEligible({ licences: 2, totalMinor: 1000 })).toBe(false);
  });
  it("checks the payment signature", () => {
    const sig = createHmac("sha256", "s").update("o|p").digest("hex");
    expect(
      verifyRazorpaySignature(
        { orderId: "o", paymentId: "p", signature: sig },
        "s",
      ),
    ).toBe(true);
    expect(
      verifyRazorpaySignature(
        { orderId: "o", paymentId: "p", signature: sig },
        "other",
      ),
    ).toBe(false);
  });
  it("is not called from any page, form or route yet", () => {
    for (const file of [
      "src/app/layout.tsx",
      "src/components/chat/site-chat.tsx",
      "src/app/api/payments/verify/route.ts",
    ]) {
      expect(read(file), file).not.toContain("payments/razorpay");
    }
  });
});

describe("tagline", () => {
  it("reads Genuine software, quoted in minutes", () => {
    expect(read("src/components/layout/footer.tsx")).toContain(
      "Genuine software, quoted in minutes",
    );
    expect(read("src/components/layout/footer.tsx")).not.toContain(
      "Buy software online",
    );
  });
});

describe("the Managing Director is never named", () => {
  it("has no option, setting or render for a director's name", () => {
    expect(read("src/lib/blocks/schemas.ts")).not.toContain("showDirector");
    expect(read("src/components/blocks/content-blocks.tsx")).not.toMatch(
      /config\.director|showDirector/,
    );
    expect(read("src/lib/site-config.ts")).not.toMatch(
      /directorName|director:/,
    );
    expect(read("src/components/admin/settings-form.tsx")).not.toContain(
      "directorName",
    );
    expect(read("prisma/seed-data/pages.ts")).not.toContain("showDirector");
  });
});

describe("the DPIIT badge", () => {
  it("reads DPIIT Recognition No. with the number, as plain text, and other badges are unchanged", async () => {
    const { certificationBadgeLabel } =
      await import("@/lib/certification-label");
    expect(
      certificationBadgeLabel({
        standard: "Startup India",
        reference: "DIPP208811",
      }),
    ).toBe("DPIIT Recognition No. DIPP208811");
    expect(
      certificationBadgeLabel({ standard: "ISO 27001", reference: "X1" }),
    ).toBe("ISO 27001");
    expect(read("src/components/layout/trust-bar.tsx")).toContain(
      "certificationBadgeLabel",
    );
    expect(read("src/components/blocks/collection-blocks.tsx")).toContain(
      "certificationBadgeLabel",
    );
  });
});
