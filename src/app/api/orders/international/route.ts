import { cookies } from "next/headers";

import { jsonError, jsonOk, withErrorHandling } from "@/lib/api";
import { requireJsonBody } from "@/lib/http/json-body";
import { verifyCsrf } from "@/lib/auth/csrf";
import { hit, LIMITS } from "@/lib/auth/rate-limit";
import { ipFromRequest } from "@/lib/auth/request";
import { getSessionUser } from "@/lib/auth/session";
import { createInternationalOrder } from "@/lib/international-order";
import { internationalCheckoutAvailable } from "@/lib/international-availability";
import { beginPayment } from "@/lib/payments/service";
import { internationalOrderSchema, fieldErrorsOf } from "@/lib/validation";
import { CURRENCY_COOKIE } from "@/lib/currency";
import { recordAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

/**
 * Direct purchase by card for a buyer outside India.
 *
 * Takes a SKU, a quantity and who is buying. The price, the currency, the absence of Indian GST and the
 * 10% international payment processing fee are all decided here from the catalogue and the administrator's
 * rate (`lib/international-order`); nothing about money comes from the request. The Stripe session is
 * started in this same request, for the reason given in `/api/orders`: the only party who can reach it is the
 * one who just placed the order.
 */
export const POST = withErrorHandling("orders.createInternational", async (request: Request) => {
  const csrfFailure = await verifyCsrf(request);
  if (csrfFailure) {
    logger.warn("order_csrf_rejected", { reason: csrfFailure });
    return jsonError("forbidden", "Your session has expired. Please reload the page and try again.");
  }

  const ip = ipFromRequest(request);
  const limit = hit(`order:${ip}`, LIMITS.enquiry.limit, LIMITS.enquiry.windowSeconds);
  if (!limit.allowed) {
    return jsonError("rate_limited", "Too many orders submitted recently. Please contact us directly.", {
      headers: { "retry-after": String(limit.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await requireJsonBody(request);
  } catch {
    return jsonError("bad_request", "The request could not be read.");
  }

  const parsed = internationalOrderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("validation_failed", "Please correct the highlighted fields.", {
      fieldErrors: fieldErrorsOf(parsed.error),
    });
  }
  if (parsed.data.website) {
    logger.warn("order_honeypot_triggered", {});
    return jsonOk({ reference: "ORD-0000-XXXXXX", payment: null });
  }

  // Before any order is written: with Stripe off, or no rate set, nothing is created.
  if (!(await internationalCheckoutAvailable())) {
    return jsonError("conflict", "Card checkout is not available at the moment. Please request a quotation and we will reply within working hours.");
  }

  const user = await getSessionUser();
  const d = parsed.data;
  const cookieCurrency = (await cookies()).get(CURRENCY_COOKIE)?.value;

  const result = await createInternationalOrder(
    { sku: d.sku, quantity: d.quantity },
    {
      name: d.contactName,
      companyName: d.companyName,
      email: d.contactEmail,
      phone: d.contactPhone,
      address: d.billingAddress || null,
      taxId: d.taxId || null,
      country: d.country,
    },
    { preferredCurrency: d.currency ?? cookieCurrency ?? null, userId: user?.id ?? null, companyId: user?.companyId ?? null },
  );
  if (!result.ok) return jsonError("conflict", result.reason);

  await recordAudit({
    actorId: user?.id ?? null,
    action: "order.created_international",
    entityType: "Order",
    entityId: result.reference,
    metadata: { sku: d.sku, quantity: d.quantity, country: d.country, currency: result.currency ?? null },
    ip,
  });

  const payment = await beginPayment(result.orderId, "stripe");
  if (!payment.ok) {
    logger.warn("order_international_payment_unavailable", { reference: result.reference, reason: payment.reason });
    return jsonError("conflict", `Your order ${result.reference} was received, but card payment could not be started. Reply to the confirmation email and we will help you pay.`);
  }

  return jsonOk({
    reference: result.reference,
    payment: {
      checkoutUrl: payment.checkoutUrl,
      providerOrderId: payment.providerOrderId,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      mode: payment.mode,
    },
  });
});
