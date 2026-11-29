/**
 * Reseller pricing and credit, as pure arithmetic.
 *
 * Money is an integer count of paise throughout, and a tier discount is a count
 * of basis points (600 is 6.00%), so no step here ever meets a floating-point
 * number it could round the wrong way. Kept free of the database so the rules
 * can be tested exhaustively; the service that places orders calls these and
 * nothing else decides a price.
 *
 * Tax is rounded per line, then summed, so the total on an order equals the sum
 * of the totals on its lines — which is what a GST invoice shows.
 */

const BPS = 10_000;

/** List price less the tier's discount, rounded half up to the nearest paisa. */
export function applyTierDiscount(listMinor: number, discountBps: number): number {
  const bps = clampBps(discountBps);
  return Math.round((listMinor * (BPS - bps)) / BPS);
}

export function clampBps(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(BPS, Math.max(0, Math.trunc(value)));
}

export type PricedLine = {
  seats: number;
  listUnitMinor: number;
  unitMinor: number;
  lineMinor: number;
  gstRatePercent: number;
  gstMinor: number;
};

export function priceLine(input: {
  listUnitMinor: number;
  seats: number;
  discountBps: number;
  gstRatePercent: number;
}): PricedLine {
  const seats = Math.trunc(input.seats);
  const unitMinor = applyTierDiscount(input.listUnitMinor, input.discountBps);
  const lineMinor = unitMinor * seats;
  return {
    seats,
    listUnitMinor: input.listUnitMinor,
    unitMinor,
    lineMinor,
    gstRatePercent: input.gstRatePercent,
    gstMinor: Math.round((lineMinor * input.gstRatePercent) / 100),
  };
}

export function summarise(lines: readonly PricedLine[]): { subtotalMinor: number; taxMinor: number; totalMinor: number } {
  const subtotalMinor = lines.reduce((sum, line) => sum + line.lineMinor, 0);
  const taxMinor = lines.reduce((sum, line) => sum + line.gstMinor, 0);
  return { subtotalMinor, taxMinor, totalMinor: subtotalMinor + taxMinor };
}

/** Limit less what is owed, never below zero. */
export function creditAvailable(limitMinor: number, usedMinor: number): number {
  return Math.max(0, limitMinor - usedMinor);
}

/** Whether an order of this size fits in what is left of the limit. */
export function withinCredit(limitMinor: number, usedMinor: number, orderMinor: number): boolean {
  return orderMinor <= creditAvailable(limitMinor, usedMinor);
}

/** The most seats one line may carry; a typing mistake must not become a six-figure order. */
export const MAX_SEATS_PER_LINE = 10_000;
