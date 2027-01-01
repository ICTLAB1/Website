import { answerFor } from "@/lib/content/answers";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { TESTIMONIALS, type Testimonial } from "@/data/testimonials";
import { BUY_BUTTON_LABEL, ONLINE_CHECKOUT_ENABLED, buyHref, quoteHrefForBuyParams } from "@/lib/checkout";
import { testimonialsFor } from "@/lib/testimonials";
import { googleRatingLabel } from "@/lib/trust";

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}

describe("online checkout is switched off in one place", () => {
  it("is off, and the button says Get price & buy", () => {
    expect(ONLINE_CHECKOUT_ENABLED).toBe(false);
    expect(BUY_BUTTON_LABEL).toBe("Get price & buy");
  });

  it("no page or component shows the words 'Buy now' while it is off", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles("src")) {
      if (file.endsWith("src/lib/checkout.ts")) continue;
      for (const [index, line] of readFileSync(file, "utf8").split("\n").entries()) {
        const trimmed = line.trim();
        const isComment = trimmed.startsWith("*") || trimmed.startsWith("//") || trimmed.startsWith("/*");
        if (!isComment && /buy now/i.test(line)) offenders.push(`${file}:${index + 1}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("sends the product, SKU and quantity to the quote form", () => {
    expect(buyHref("MS-365-BP")).toBe("/enquiry?sku=MS-365-BP");
    expect(buyHref("MS-365-BP", 5)).toBe("/enquiry?sku=MS-365-BP&qty=5");
    expect(buyHref("A B", 1)).toBe("/enquiry?sku=A+B");
  });

  it("goes to checkout only when it is switched on", () => {
    expect(buyHref("X1", 3, true)).toMatch(/^\/buy\?sku=X1/);
  });

  it("keeps the visitor's choices when an old /buy link is opened", () => {
    expect(quoteHrefForBuyParams({ sku: "X1", qty: "4" })).toBe("/enquiry?sku=X1&qty=4");
    expect(quoteHrefForBuyParams({})).toBe("/enquiry");
  });

  it("the /buy page and the orders endpoint both honour the setting", () => {
    expect(readFileSync("src/app/buy/page.tsx", "utf8")).toMatch(/if \(!ONLINE_CHECKOUT_ENABLED\) redirect\(/);
    expect(readFileSync("src/app/api/orders/route.ts", "utf8")).toMatch(/!ONLINE_CHECKOUT_ENABLED/);
  });
});

describe("What customers say", () => {
  const sample: Testimonial = {
    quote: "Sample words",
    personName: "A Person",
    jobTitle: "Role",
    company: "Co",
    city: "City",
    productBought: "Product",
    date: "2026-01-01",
    permissionConfirmed: true,
    productSlug: "autocad",
    brandSlug: "autodesk",
  };

  it("ships with no quotes, so no page shows the block", () => {
    expect(TESTIMONIALS).toEqual([]);
    expect(testimonialsFor({ productSlug: "autocad", brandSlug: "autodesk" })).toEqual([]);
  });

  it("shows a quote only when permission is confirmed", () => {
    expect(testimonialsFor({ brandSlug: "autodesk" }, [{ ...sample, permissionConfirmed: false }])).toEqual([]);
    expect(testimonialsFor({ brandSlug: "autodesk" }, [sample])).toHaveLength(1);
  });

  it("matches by product or brand and not otherwise", () => {
    expect(testimonialsFor({ productSlug: "autocad" }, [sample])).toHaveLength(1);
    expect(testimonialsFor({ brandSlug: "adobe" }, [sample])).toEqual([]);
    expect(testimonialsFor({ productSlug: "revit" }, [sample])).toEqual([]);
  });

  it("adds no Review or star-rating markup", () => {
    for (const file of ["src/components/reviews/customer-say.tsx", "src/lib/testimonials.ts", "src/data/testimonials.ts"]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/"@type"|aggregateRating|ratingValue/);
    }
  });
});

describe("Google rating line", () => {
  it("reads its numbers from the single setting and links to the Google reviews", () => {
    expect(googleRatingLabel(4.6, 24)).toContain("4.6");
    expect(googleRatingLabel(4.6, 24)).toContain("24");
    const badge = readFileSync("src/components/trust/google-rating-badge.tsx", "utf8");
    expect(badge).toContain("config.google.rating");
    expect(badge).toContain("GOOGLE_PROFILE_URL");
  });
});

describe("FAQs open and close", () => {
  it("the Quick answer box shows its questions as dropdowns, not plain headings", () => {
    const source = readFileSync("src/components/marketing/answer-block.tsx", "utf8");
    expect(source).toContain("FaqAccordion");
    expect(source).not.toMatch(/<h2[^>]*>\{qa\.q\}/);
  });
});

describe("Customer reviews block", () => {
  it("renders nothing when a product has no reviews", async () => {
    const { ReviewList } = await import("@/components/reviews/review-list");
    expect(ReviewList({ reviews: [], summary: { average: null, count: 0, distribution: {} } as never })).toBeNull();
    expect(readFileSync("src/components/reviews/review-list.tsx", "utf8")).not.toContain("No reviews for this yet");
  });
});

describe("Company details", () => {
  it("reads the founding year from the one setting", async () => {
    const { sinceLabel } = await import("@/lib/trust");
    expect(sinceLabel(2021)).toBe("Since 2021");
    expect(sinceLabel(null)).toBeNull();
    expect(readFileSync("src/components/marketing/why-us-band.tsx", "utf8")).toContain("config.foundedYear");
  });
});

describe("Contact page", () => {
  it("shows the sales email only, not the separate enterprise address", () => {
    expect(readFileSync("src/app/contact/page.tsx", "utf8")).not.toContain("config.email.enterprise");
  });
});

describe("Quick answers state no prices", () => {
  it("no Quick answer or its questions use a price token", () => {
    for (const file of ["answers", "answers-competitor", "answers-guides", "answers-prompt18"]) {
      const lines = readFileSync(`src/lib/content/${file}.ts`, "utf8")
        .split("\n")
        .filter((line) => !line.trim().startsWith("*") && !line.trim().startsWith("//"))
        // The one place a price may sit is a page's own `priceLine`, checked below.
        .filter((line) => !line.trim().startsWith("priceLine:"));
      expect(lines.filter((line) => /\{\{(annual|price|gst):/.test(line))).toEqual([]);
    }
  });

  it("a price line is on only the pages whose own product has a catalogue price", () => {
    const withPrice = [
      "/products/microsoft-office-ltsc-professional-plus-2024",
      "/products/windows-11-pro-upgrade",
      "/blog/autocad-subscription-price-in-india",
    ];
    for (const path of withPrice) expect(answerFor(path)?.priceLine, path).toMatch(/\{\{price:[a-z0-9-]+\}\}/);
    // Quoted on request, so no price: the Standard page and the price list.
    for (const path of ["/products/microsoft-office-ltsc-standard-2024", "/price-list"]) {
      expect(answerFor(path)?.priceLine, path).toBeUndefined();
    }
  });
});
