import "server-only";
import { prisma } from "@/lib/db";
import { publicReference } from "@/lib/auth/tokens";
import { resolveVariantsBySku } from "@/lib/queries/catalogue";
import { isDirectlyPurchasable } from "@/lib/catalogue/audience";
import { effectivePriceMinor, formatMoney } from "@/lib/money";
import { escapeHtml, notifyInternal, sendMail } from "@/lib/mail";
import { getSiteConfig } from "@/lib/site-config";
import { logger } from "@/lib/logger";
import {
  INTERNATIONAL_FEE_LABEL,
  INTERNATIONAL_FEE_PERCENT,
  isOverseasCountry,
  overseasCurrencyFor,
  overseasTotals,
  overseasUnitPriceMinor,
  type OverseasCurrency,
} from "@/lib/international-checkout";
import type { OrderResult } from "@/lib/order-service";

/**
 * An order from a buyer outside India, written in US dollars or UAE dirhams, with no Indian GST and the
 * 10% international payment processing fee. See `lib/international-checkout` for the rules.
 *
 * Priced here from the catalogue and the administrator's exchange rate; nothing about a price, a currency
 * or the fee comes from the request. Raised as PENDING and paid through Stripe straight after
 * (`beginPayment`), so a failed or abandoned payment leaves an order that can be paid again.
 */

export type InternationalBuyer = {
  name: string;
  companyName: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  taxId?: string | null;
  country: string;
};

export async function createInternationalOrder(
  line: { sku: string; quantity: number },
  buyer: InternationalBuyer,
  context: { preferredCurrency?: string | null; userId?: string | null; companyId?: string | null },
): Promise<OrderResult & { currency?: OverseasCurrency }> {
  if (!isOverseasCountry(buyer.country)) {
    return { ok: false, reason: "Online card checkout is for customers outside India. Please request a quotation." };
  }

  const config = await getSiteConfig();
  const currency = overseasCurrencyFor(context.preferredCurrency, config.rates);
  if (!currency) {
    return { ok: false, reason: "Card checkout is not available in your currency yet. Please request a quotation." };
  }

  const [variant] = await resolveVariantsBySku([line.sku]);
  // Enquiry-only products, entitlement-restricted rates and zero prices are never checkout lines.
  if (!variant || variant.product.purchaseMode === "ENQUIRY" || !isDirectlyPurchasable(variant.audience)) {
    return { ok: false, reason: "That product cannot be ordered online. Please request a quotation." };
  }

  const unitInr = effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor);
  const unitMinor = unitInr > 0 ? overseasUnitPriceMinor(unitInr, currency, config.rates) : null;
  if (unitMinor == null) {
    return { ok: false, reason: "That product cannot be ordered online. Please request a quotation." };
  }

  const quantity = Math.max(1, Math.floor(line.quantity));
  const lineTotalMinor = unitMinor * quantity;
  const totals = overseasTotals([lineTotalMinor]);
  // Every money column is a 32-bit integer.
  if (totals.totalMinor > 2_000_000_000) {
    return { ok: false, reason: "An order this large needs a quotation. Please request one and our team will price it for you." };
  }

  const reference = publicReference("ORD");
  const created = await prisma.order.create({
    select: { id: true },
    data: {
      reference,
      status: "PENDING",
      userId: context.userId ?? null,
      companyId: context.companyId ?? null,
      currency,
      subtotalMinor: totals.subtotalMinor,
      discountMinor: 0,
      taxMinor: 0,
      feeMinor: totals.feeMinor,
      totalMinor: totals.totalMinor,
      country: buyer.country,
      billingGstin: buyer.taxId ?? null,
      billingName: buyer.companyName,
      billingEmail: buyer.email,
      billingPhone: buyer.phone ?? null,
      billingAddress: buyer.address ?? null,
      items: {
        create: [
          {
            productId: variant.product.id,
            variantId: variant.id,
            productName: `${variant.product.name} — ${variant.name}`,
            sku: variant.sku,
            quantity,
            unitPriceMinor: unitMinor,
            discountMinor: 0,
            gstRatePercent: 0,
            lineTotalMinor,
          },
        ],
      },
    },
  });

  await notifyInternationalOrder(reference, buyer, currency, totals, `${variant.product.name} — ${variant.name} × ${quantity}`);
  logger.info("order_created_international", { reference, currency, country: buyer.country });
  return { ok: true, reference, orderId: created.id, currency };
}

async function notifyInternationalOrder(
  reference: string,
  buyer: InternationalBuyer,
  currency: OverseasCurrency,
  totals: { subtotalMinor: number; feeMinor: number; totalMinor: number },
  item: string,
) {
  const site = await getSiteConfig();
  const subtotal = formatMoney(totals.subtotalMinor, currency);
  const fee = formatMoney(totals.feeMinor, currency);
  const total = formatMoney(totals.totalMinor, currency);

  void notifyInternal({
    replyTo: buyer.email,
    subject: `New overseas order ${reference} — ${buyer.companyName} (${buyer.country})`,
    text: [
      `Order reference: ${reference}`,
      `Company:   ${buyer.companyName}`,
      `Contact:   ${buyer.name} <${buyer.email}>`,
      buyer.phone ? `Phone:     ${buyer.phone}` : null,
      `Country:   ${buyer.country}`,
      buyer.taxId ? `Tax ID:    ${buyer.taxId}` : null,
      `Item:      ${item}`,
      `Goods:     ${subtotal}`,
      `${INTERNATIONAL_FEE_LABEL} (${INTERNATIONAL_FEE_PERCENT}%): ${fee}`,
      `Total:     ${total} (card payment pending)`,
    ]
      .filter((l) => l !== null)
      .join("\n"),
  });

  void sendMail({
    to: buyer.email,
    subject: `Your order ${reference}`,
    text: [
      `Hello ${buyer.name},`,
      "",
      `Thank you for your order ${reference}: ${item}.`,
      "",
      `Goods:  ${subtotal}`,
      `${INTERNATIONAL_FEE_LABEL} (${INTERNATIONAL_FEE_PERCENT}%):  ${fee}`,
      `Total:  ${total}`,
      "",
      "You are being taken to our card payment page. If it did not complete, reply to this email and we will help you pay.",
      "",
      site.tradingName,
    ].join("\n"),
    html: [
      `<p>Hello ${escapeHtml(buyer.name)},</p>`,
      `<p>Thank you for your order <strong>${escapeHtml(reference)}</strong>: ${escapeHtml(item)}.</p>`,
      `<p>Goods: ${escapeHtml(subtotal)}<br>${escapeHtml(INTERNATIONAL_FEE_LABEL)} (${INTERNATIONAL_FEE_PERCENT}%): ${escapeHtml(fee)}<br><strong>Total: ${escapeHtml(total)}</strong></p>`,
      "<p>You are being taken to our card payment page. If it did not complete, reply to this email and we will help you pay.</p>",
      `<p>${escapeHtml(site.tradingName)}</p>`,
    ].join(""),
    purpose: "transactional",
  });
}
