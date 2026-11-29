import { describe, expect, it } from "vitest";

import { applyTierDiscount, clampBps, creditAvailable, priceLine, summarise, withinCredit } from "@/lib/reseller/pricing";
import { resellerMayCancel, staffMayMove, STAFF_TRANSITIONS } from "@/lib/reseller/status";

describe("tier discount", () => {
  it("takes the percentage off, in whole paise", () => {
    // 6.00% off ₹10,320.00
    expect(applyTierDiscount(1_032_000, 600)).toBe(970_080);
  });

  it("rounds half up and never produces a fraction", () => {
    expect(Number.isInteger(applyTierDiscount(999_999, 333))).toBe(true);
    // 0.5 paisa rounds up
    expect(applyTierDiscount(1, 5000)).toBe(1);
  });

  it("is the list price at zero and free at 100%", () => {
    expect(applyTierDiscount(204_000, 0)).toBe(204_000);
    expect(applyTierDiscount(204_000, 10_000)).toBe(0);
  });

  it("treats a nonsense discount as a safe one", () => {
    expect(clampBps(-5)).toBe(0);
    expect(clampBps(250_000)).toBe(10_000);
    expect(clampBps(Number.NaN)).toBe(0);
  });
});

describe("lines and totals", () => {
  it("prices a line and its GST from the discounted unit price", () => {
    const line = priceLine({ listUnitMinor: 1_032_000, seats: 10, discountBps: 600, gstRatePercent: 18 });
    expect(line.unitMinor).toBe(970_080);
    expect(line.lineMinor).toBe(9_700_800);
    expect(line.gstMinor).toBe(1_746_144);
  });

  it("makes the order total the sum of its lines", () => {
    const a = priceLine({ listUnitMinor: 204_000, seats: 3, discountBps: 300, gstRatePercent: 18 });
    const b = priceLine({ listUnitMinor: 2_196_000, seats: 2, discountBps: 300, gstRatePercent: 18 });
    const total = summarise([a, b]);
    expect(total.subtotalMinor).toBe(a.lineMinor + b.lineMinor);
    expect(total.taxMinor).toBe(a.gstMinor + b.gstMinor);
    expect(total.totalMinor).toBe(total.subtotalMinor + total.taxMinor);
  });

  it("is empty for no lines", () => {
    expect(summarise([])).toEqual({ subtotalMinor: 0, taxMinor: 0, totalMinor: 0 });
  });
});

describe("credit", () => {
  it("is the limit less what is owed, never negative", () => {
    expect(creditAvailable(1_000_000, 360_000)).toBe(640_000);
    expect(creditAvailable(1_000_000, 1_500_000)).toBe(0);
  });

  it("allows an order that exactly fits and refuses one paisa over", () => {
    expect(withinCredit(1_000, 400, 600)).toBe(true);
    expect(withinCredit(1_000, 400, 601)).toBe(false);
  });

  it("refuses everything when no credit has been extended", () => {
    expect(withinCredit(0, 0, 1)).toBe(false);
  });
});

describe("order status rules", () => {
  it("lets staff move an order forward and sideways, never back from the end", () => {
    expect(staffMayMove("PLACED", "SUBMITTED")).toBe(true);
    expect(staffMayMove("SUBMITTED", "PROVISIONED")).toBe(true);
    expect(staffMayMove("NEEDS_ATTENTION", "SUBMITTED")).toBe(true);
    expect(staffMayMove("PROVISIONED", "SUBMITTED")).toBe(false);
    expect(staffMayMove("CANCELLED", "PLACED")).toBe(false);
  });

  it("does not let an order skip straight from placed to provisioned", () => {
    expect(staffMayMove("PLACED", "PROVISIONED")).toBe(false);
  });

  it("ends at provisioned and cancelled", () => {
    expect(STAFF_TRANSITIONS.PROVISIONED).toEqual([]);
    expect(STAFF_TRANSITIONS.CANCELLED).toEqual([]);
  });

  it("lets a reseller withdraw an order only before staff have acted", () => {
    expect(resellerMayCancel("PLACED")).toBe(true);
    expect(resellerMayCancel("SUBMITTED")).toBe(false);
    expect(resellerMayCancel("PROVISIONED")).toBe(false);
  });
});
