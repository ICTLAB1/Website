import { describe, expect, it } from "vitest";

import { annualPriceText, isAnnualPerUser, monthlyEquivalentMinor } from "@/lib/price-display";

describe("annual price wording", () => {
  it("is annual ÷ 12 to the nearest rupee, computed", () => {
    expect(monthlyEquivalentMinor(2_040_00)).toBe(170_00);
    expect(monthlyEquivalentMinor(10_320_00)).toBe(860_00);
    expect(monthlyEquivalentMinor(21_960_00)).toBe(1_830_00);
    expect(monthlyEquivalentMinor(38_940_00)).toBe(3_245_00);
    // 1,000 ÷ 12 = 83.33 → 83; 1,006 ÷ 12 = 83.83 → 84
    expect(monthlyEquivalentMinor(1_000_00)).toBe(83_00);
    expect(monthlyEquivalentMinor(1_006_00)).toBe(84_00);
  });

  it("uses the one wording", () => {
    expect(annualPriceText(2_040_00)).toBe("₹2,040 /user/year (≈ ₹170/month) + GST");
  });

  it("never divides a price that is already monthly", () => {
    expect(isAnnualPerUser({ termMonths: 12, seats: 1, name: "Annual commitment, billed yearly" })).toBe(true);
    expect(isAnnualPerUser({ termMonths: 12, seats: 1, name: "Annual commitment, billed monthly" })).toBe(false);
    expect(isAnnualPerUser({ termMonths: 1, seats: 1, name: "Monthly" })).toBe(false);
    expect(isAnnualPerUser({ termMonths: 12, seats: 5, name: "Annual commitment, billed yearly" })).toBe(false);
    expect(isAnnualPerUser({ termMonths: null, seats: 1, name: "Perpetual" })).toBe(false);
  });
});
