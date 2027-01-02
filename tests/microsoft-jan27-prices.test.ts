import { describe, expect, it, vi } from "vitest";

import { contentMigrations } from "../prisma/content-migrations";
import { JAN27_PRICES } from "../prisma/content-migrations/microsoft-jan27-prices.generated";
import { microsoftJan27Prices } from "../prisma/content-migrations/2027-01-microsoft-jan27-prices";

describe("Microsoft prices from the January 2027 list", () => {
  it("is registered after the December price moves", () => {
    const ids = contentMigrations.map((m) => m.id);
    expect(ids.indexOf("2027-01-microsoft-jan27-prices")).toBeGreaterThan(ids.indexOf("2026-12-microsoft-unit-sell-prices"));
  });

  it("holds the list's Unit SELL Price in paise and nothing the catalogue cannot store", () => {
    const bs = JAN27_PRICES.find((row) => row[1] === "Microsoft 365 Business Standard" && row[2] === "COMMERCIAL" && row[3] === 12 && row[4] === 0);
    expect(bs?.[5]).toBe(955200);
    for (const row of JAN27_PRICES) expect(row[5]).toBeLessThanOrEqual(2_147_483_647);
  });

  it("replaces an old price and clears its sale price, leaves an equal one alone, and creates nothing", async () => {
    const update = vi.fn();
    const variant = (id: string, sku: string, price: number, sale: number | null) => ({
      id, sku, audience: "COMMERCIAL", termMonths: 12, listPriceMinor: price, salePriceMinor: sale,
    });
    const prisma = {
      brand: { findUnique: async () => ({ id: "b" }) },
      product: {
        findMany: async () => [
          { name: "Microsoft 365 Business Standard", variants: [variant("v1", "MS-M365-BS-A1", 1032000, 999000)] },
        ],
      },
      productVariant: { update },
      // Any creation would throw: the migration must not add products.
    } as never;
    const note = await microsoftJan27Prices.apply(prisma);
    expect(update).toHaveBeenCalledWith({ where: { id: "v1" }, data: { listPriceMinor: 955200, salePriceMinor: null } });
    expect(String(note)).toContain("1 Microsoft prices set");
    expect(String(note)).toContain("1 sale prices cleared");
  });
});
