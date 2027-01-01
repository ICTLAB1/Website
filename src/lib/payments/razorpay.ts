import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay checkout for small single-licence orders: prepared, and switched OFF.
 *
 * Nothing in the site's pages, forms or routes calls this yet. It becomes usable only when all of these hold:
 *   - `RAZORPAY_CHECKOUT_ENABLED` is exactly "true",
 *   - `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set (from the environment, never written into the code).
 * Until the owner has opened a Razorpay account and decides, `razorpayEnabled()` is false and the helpers refuse.
 *
 * ## Which orders it is for
 *
 * A single licence, with an order total under ₹25,000 including GST. Anything larger, or with more than one licence,
 * stays on the quotation route, where a person checks availability and the price is fixed in writing.
 */

/** ₹25,000 in paise. An order must be strictly under this. */
export const RAZORPAY_MAX_ORDER_MINOR = 25_000 * 100;

export function razorpayEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.RAZORPAY_CHECKOUT_ENABLED === "true" && Boolean(env.RAZORPAY_KEY_ID?.trim()) && Boolean(env.RAZORPAY_KEY_SECRET?.trim());
}

/** Whether an order is eligible: one licence, and a total under ₹25,000. Says nothing about whether the gateway is on. */
export function razorpayEligible(order: { licences: number; totalMinor: number }): boolean {
  return order.licences === 1 && Number.isInteger(order.totalMinor) && order.totalMinor > 0 && order.totalMinor < RAZORPAY_MAX_ORDER_MINOR;
}

/** Creates a Razorpay order for an eligible order. Refuses while the gateway is switched off. */
export async function createRazorpayOrder(input: { receipt: string; totalMinor: number; licences: number }): Promise<{ id: string } | null> {
  if (!razorpayEnabled() || !razorpayEligible(input)) return null;
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: input.totalMinor, currency: "INR", receipt: input.receipt }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { id?: string };
  return body.id ? { id: body.id } : null;
}

/** Checks the signature Razorpay returns after payment: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function verifyRazorpaySignature(input: { orderId: string; paymentId: string; signature: string }, secret = process.env.RAZORPAY_KEY_SECRET): boolean {
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(`${input.orderId}|${input.paymentId}`).digest("hex");
  const given = Buffer.from(input.signature, "hex");
  const want = Buffer.from(expected, "hex");
  return given.length === want.length && timingSafeEqual(given, want);
}
