import type { ResellerOrderStatus } from "@prisma/client";

/**
 * Which order statuses may follow which, for staff and for the reseller.
 *
 * Declared once so the screen that offers a button and the action behind it
 * cannot disagree. A PROVISIONED order has no way back: a subscription that
 * exists with Microsoft is changed through Microsoft's own rules, not by
 * flipping a status here.
 */
export const STAFF_TRANSITIONS: Record<ResellerOrderStatus, readonly ResellerOrderStatus[]> = {
  PLACED: ["SUBMITTED", "NEEDS_ATTENTION", "CANCELLED"],
  SUBMITTED: ["PROVISIONED", "NEEDS_ATTENTION", "CANCELLED"],
  NEEDS_ATTENTION: ["SUBMITTED", "PROVISIONED", "CANCELLED"],
  PROVISIONED: [],
  CANCELLED: [],
};

export function staffMayMove(from: ResellerOrderStatus, to: ResellerOrderStatus): boolean {
  return STAFF_TRANSITIONS[from].includes(to);
}

/** A reseller may withdraw an order only while TechZoid has not yet acted on it. */
export function resellerMayCancel(status: ResellerOrderStatus): boolean {
  return status === "PLACED";
}

export const ORDER_STATUS_LABEL: Record<ResellerOrderStatus, string> = {
  PLACED: "Placed",
  SUBMITTED: "Submitted to Microsoft",
  PROVISIONED: "Provisioned",
  NEEDS_ATTENTION: "Needs attention",
  CANCELLED: "Cancelled",
};

/** The five steps a healthy order passes through, for the reseller's tracker. */
export const ORDER_STEPS: ReadonlyArray<{ status: ResellerOrderStatus; label: string }> = [
  { status: "PLACED", label: "Placed" },
  { status: "SUBMITTED", label: "Submitted to Microsoft" },
  { status: "PROVISIONED", label: "Provisioned" },
];

export function stepIndex(status: ResellerOrderStatus): number {
  const at = ORDER_STEPS.findIndex((step) => step.status === status);
  return at === -1 ? -1 : at;
}
