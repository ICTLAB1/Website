import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const findMany = vi.fn();
vi.mock("@/lib/db", () => ({ prisma: { uaePrice: { findMany: (...args: unknown[]) => findMany(...args) } } }));
vi.mock("@/lib/region-server", () => ({ getRegion: async () => "AE" }));
vi.mock("@/lib/site-config", () => ({ getSiteConfig: async () => ({ rates: { AED: 2174 } }) }));

import { toDisplay } from "@/lib/currency";
import { pricesForRegion, rupeeEquivalentPaise } from "@/lib/queries/region-prices";

describe("AED prices set for the UAE site are the ones shown there", () => {
  it("turns a dirham price into the rupee figure the site's conversion maps back to it, exactly", () => {
    for (const fils of [10200, 51800, 110200, 195700, 100, 12345600]) {
      const paise = rupeeEquivalentPaise(fils, 18, 2174);
      expect(toDisplay(paise, 18, "AED", { USD: null, AED: 2174 }).amountMinor).toBe(fils);
    }
  });

  it("replaces the price of an option that has a UAE price, clears its sale price, and leaves others converted as before", async () => {
    findMany.mockResolvedValue([{ listFils: 51800, variant: { sku: "A" } }]);
    const data = {
      name: "p",
      variants: [
        { sku: "A", listPriceMinor: 955200, salePriceMinor: 900000, gstRatePercent: 18 },
        { sku: "B", listPriceMinor: 100000, salePriceMinor: null, gstRatePercent: 18 },
      ],
    };
    const out = await pricesForRegion(data);
    const [a, b] = out.variants;
    expect(toDisplay(a!.listPriceMinor, 18, "AED", { USD: null, AED: 2174 }).amountMinor).toBe(51800);
    expect(a!.salePriceMinor).toBeNull();
    expect(b).toEqual(data.variants[1]);
  });
});
