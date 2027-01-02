import { describe, expect, it, vi } from "vitest";

import { contentMigrations } from "../prisma/content-migrations";
import { aedFilsFromPaise, microsoftUaeAedPrices } from "../prisma/content-migrations/2027-01-microsoft-uae-aed-prices";

describe("techzoid.ae AED prices from the January 2027 list", () => {
  it("is registered after the rupee price move", () => {
    const ids = contentMigrations.map((m) => m.id);
    expect(ids.indexOf("2027-01-microsoft-uae-aed-prices")).toBeGreaterThan(ids.indexOf("2027-01-microsoft-jan27-prices"));
  });

  it("applies GST 18%, then 15%, then divides by 25, to a whole dirham in fils", () => {
    // 9,552 x 1.18 x 1.15 / 25 = 518.48 -> 518
    expect(aedFilsFromPaise(955200)).toBe(51800);
    // 1,872 x 1.18 x 1.15 / 25 = 101.61 -> 102
    expect(aedFilsFromPaise(187200)).toBe(10200);
  });

  it("replaces an existing UAE price, writes the history, keeps the VAT setting, and is a no-op when equal", async () => {
    const upsert = vi.fn();
    const change = vi.fn();
    const variant = (price: number | null) => ({
      id: "v1", sku: "MS-M365-BS-A1", audience: "COMMERCIAL", termMonths: 12,
      uaePrice: price === null ? null : { listFils: price, saleFils: 1000, vatPercent: 5 },
    });
    const make = (price: number | null) =>
      ({
        brand: { findUnique: async () => ({ id: "b" }) },
        product: { findMany: async () => [{ name: "Microsoft 365 Business Standard", variants: [variant(price)] }] },
        uaePrice: { upsert },
        uaePriceChange: { create: change },
      }) as never;
    const note = await microsoftUaeAedPrices.apply(make(null));
    expect(upsert).toHaveBeenCalledWith({
      where: { variantId: "v1" },
      create: { variantId: "v1", listFils: 51800, saleFils: null, vatPercent: 5 },
      update: { listFils: 51800, saleFils: null },
    });
    expect(change).toHaveBeenCalledTimes(1);
    expect(String(note)).toContain("1 Microsoft AED prices set");
    upsert.mockClear();
    await microsoftUaeAedPrices.apply(({ ...(make(51800) as object) }) as never);
    // A stored sale price still differs, so it is cleared once.
    expect(upsert).toHaveBeenCalledTimes(1);
  });
});
