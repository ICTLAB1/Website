import { describe, expect, it } from "vitest";

import { PRICE_CHANGES } from "../prisma/content-migrations/2026-12-lt-and-acrobat-prices";

describe("AutoCAD LT and Acrobat Pro for Teams prices", () => {
  it("are ₹30,000 and ₹24,156 excluding GST, in paise", () => {
    expect(PRICE_CHANGES.map((change) => [change.sku, change.listPriceMinor])).toEqual([
      ["ADSK-ACADLT-1Y", 3_000_000],
      ["ADB-ACR-PRO-TEAM-A1", 2_415_600],
    ]);
  });
});
