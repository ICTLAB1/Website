import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  prisma: {
    productVariant: {
      findMany: async () => [
        { listPriceMinor: 204000, salePriceMinor: null, gstRatePercent: 18, termMonths: 12, seats: 1, name: "1 year", product: { slug: "basic", brand: { slug: "microsoft" } } },
        { listPriceMinor: 1032000, salePriceMinor: null, gstRatePercent: 18, termMonths: 12, seats: 1, name: "1 year", product: { slug: "standard", brand: { slug: "microsoft" } } },
      ],
    },
  },
}));
vi.mock("@/lib/queries/cached", () => ({ cached: (fn: unknown) => fn }));

import { resolvePriceTokens } from "@/lib/price-tokens";

describe("prices in a passage with several yearly figures", () => {
  it("states the basis once, then gives plain figures", async () => {
    const text = (await resolvePriceTokens(["Basic is {{annual:basic}} and Standard is {{annual:standard}}."]))[0]!;
    expect(text).toContain("₹2,040");
    expect(text).toContain("₹10,320");
    expect(text.match(/\+ GST/g)?.length).toBe(1);
    expect(text.match(/\/month/g)?.length).toBe(1);
  });

  it("does not say GST twice when the passage already says excluding GST", async () => {
    for (const source of ["It costs {{annual:basic}} excluding GST.", "It costs {{annual:basic}} in India, excluding GST, or more with tax."]) {
      const text = (await resolvePriceTokens([source]))[0]!;
      expect(text).not.toMatch(/\+ GST/);
      expect(text).toMatch(/excluding GST/);
      expect(text).toContain("/month");
    }
  });
});
