import { describe, expect, it } from "vitest";

import { autodeskPricePlus25 } from "../prisma/content-migrations/2026-12-autodesk-price-plus-25";

type Variant = { id: string; listPriceMinor: number; salePriceMinor: number | null; gstRatePercent: number };

function fakePrisma(variants: Variant[]) {
  const history: Array<{ variantId: string; note: string }> = [];
  return {
    history,
    variants,
    productVariant: {
      findMany: async () => variants.filter((variant) => variant.listPriceMinor > 0),
      update: async ({ where, data }: { where: { id: string }; data: Partial<Variant> }) => {
        Object.assign(variants.find((variant) => variant.id === where.id)!, data);
      },
    },
    price: {
      findFirst: async ({ where }: { where: { variantId: string; note: string } }) =>
        history.find((row) => row.variantId === where.variantId && row.note === where.note) ?? null,
      create: async ({ data }: { data: { variantId: string; note: string } }) => void history.push(data),
    },
  };
}

describe("Autodesk prices plus 25%", () => {
  it("raises list and sale prices to the whole rupee, leaves zero alone", async () => {
    const db = fakePrisma([
      { id: "a", listPriceMinor: 14_125_000, salePriceMinor: null, gstRatePercent: 18 },
      { id: "b", listPriceMinor: 3_750_000, salePriceMinor: 3_000_033, gstRatePercent: 18 },
      { id: "c", listPriceMinor: 0, salePriceMinor: null, gstRatePercent: 18 },
    ]);
    await autodeskPricePlus25.apply(db as never);
    expect(db.variants[0]!.listPriceMinor).toBe(17_656_300);
    expect(db.variants[1]!.listPriceMinor).toBe(4_687_500);
    expect(db.variants[1]!.salePriceMinor).toBe(3_750_000);
    expect(db.variants[2]!.listPriceMinor).toBe(0);
  });

  it("cannot raise a price twice", async () => {
    const db = fakePrisma([{ id: "a", listPriceMinor: 10_000_000, salePriceMinor: null, gstRatePercent: 18 }]);
    await autodeskPricePlus25.apply(db as never);
    await autodeskPricePlus25.apply(db as never);
    expect(db.variants[0]!.listPriceMinor).toBe(12_500_000);
    expect(db.history).toHaveLength(1);
  });
});
