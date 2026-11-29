import "server-only";

import type { LicenceType, Prisma, ResellerAccount, ResellerOrderStatus } from "@prisma/client";

import { publicVariantWhere } from "@/lib/catalogue/audience";
import { prisma } from "@/lib/db";
import { publicReference } from "@/lib/auth/tokens";
import { effectivePriceMinor } from "@/lib/money";
import { convertMinor, ratePaise, isQuoteCurrency, type QuoteCurrency } from "@/lib/quote-currency";
import { getSiteConfig } from "@/lib/site-config";
import { priceLine, summarise, withinCredit, creditAvailable, type PricedLine } from "@/lib/reseller/pricing";
import { ORDER_STATUS_LABEL, resellerMayCancel, staffMayMove } from "@/lib/reseller/status";

/**
 * The reseller portal's operations.
 *
 * Every function that changes anything takes the identity of whoever is acting
 * and checks what that identity may do here, because a server action that
 * trusted its form would let a reseller name somebody else's customer. Prices are
 * recomputed from the catalogue at the moment an order is placed; nothing the
 * browser sends about money is used.
 *
 * Phase 1 is manual fulfilment: an order is recorded here and staff place it with
 * Microsoft by hand, then move it along. The ledger is what the credit limit is
 * checked against, so a reseller cannot order past what they owe.
 */

/** Variant types a reseller can buy through this portal. Goods and perpetual licences are quoted separately. */
export const ORDERABLE_LICENCE_TYPES: LicenceType[] = ["CSP", "SUBSCRIPTION_ANNUAL", "SUBSCRIPTION_MONTHLY"];

/** The rates an administrator has set. A currency with none is not offered. */
export async function currentRates() {
  return (await getSiteConfig()).rates;
}

/** A catalogue (rupee) price restated in a reseller's billing currency, or null when that currency has no rate. */
export function inBillingCurrency(inrMinor: number, currency: string, rates: Awaited<ReturnType<typeof currentRates>>): number | null {
  if (!isQuoteCurrency(currency)) return null;
  return convertMinor(inrMinor, "INR", currency, rates);
}

export type OrderFailure = { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export async function resellerForCompany(companyId: string | null | undefined) {
  if (!companyId) return null;
  return prisma.resellerAccount.findUnique({ where: { companyId }, include: { tier: true, company: { select: { name: true } } } });
}

export async function creditUsedMinor(resellerId: string, client: Prisma.TransactionClient | typeof prisma = prisma): Promise<number> {
  const sum = await client.resellerLedgerEntry.aggregate({ where: { resellerId }, _sum: { amountMinor: true } });
  return sum._sum.amountMinor ?? 0;
}

export async function creditSummary(account: Pick<ResellerAccount, "id" | "creditLimitMinor">) {
  const used = await creditUsedMinor(account.id);
  return { limitMinor: account.creditLimitMinor, usedMinor: used, availableMinor: creditAvailable(account.creditLimitMinor, used) };
}

/** Microsoft products a reseller may order, with each orderable variant. */
export async function marketplaceProducts() {
  const variantWhere = {
    ...publicVariantWhere,
    licenceType: { in: ORDERABLE_LICENCE_TYPES },
    listPriceMinor: { gt: 0 },
  } satisfies Prisma.ProductVariantWhereInput;
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE", deletedAt: null, brand: { slug: "microsoft" }, variants: { some: variantWhere } },
    orderBy: [{ popularity: "desc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      shortDescription: true,
      category: { select: { name: true } },
      variants: {
        where: variantWhere,
        orderBy: [{ licenceType: "asc" }, { listPriceMinor: "asc" }],
        select: { id: true, name: true, sku: true, licenceType: true, termMonths: true, listPriceMinor: true, salePriceMinor: true, gstRatePercent: true },
      },
    },
  });
  return products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      sku: variant.sku,
      licenceType: variant.licenceType,
      termMonths: variant.termMonths,
      listUnitMinor: effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor),
      gstRatePercent: variant.gstRatePercent,
    })),
  }));
}

/* ───────────────────────── applying and deciding ───────────────────────── */

export async function decideApplication(input: {
  accountId: string;
  decision: "APPROVE" | "REJECT" | "SUSPEND" | "REINSTATE" | "REQUEST_INFO";
  tierId?: string | null;
  creditLimitMinor?: number;
  billingCurrency?: string;
  decisionNote?: string | null;
  kycNotes?: string | null;
  decidedByUserId: string;
}): Promise<{ ok: true; status: ResellerAccount["status"] } | OrderFailure> {
  const account = await prisma.resellerAccount.findUnique({ where: { id: input.accountId } });
  if (!account) return { ok: false, error: "That reseller no longer exists." };
  const target = { APPROVE: "APPROVED", REJECT: "REJECTED", SUSPEND: "SUSPENDED", REINSTATE: "APPROVED", REQUEST_INFO: "INFO_REQUESTED" } as const;
  const status = target[input.decision];

  if (account.status === "DRAFT") return { ok: false, error: "This application has not been submitted yet, so there is nothing to decide." };
  if (input.decision === "REQUEST_INFO" && !input.decisionNote?.trim()) return { ok: false, error: "Say what the applicant needs to add or correct." };
  if ((input.decision === "REQUEST_INFO" || input.decision === "REJECT") && !["APPLIED", "INFO_REQUESTED", "REJECTED"].includes(account.status)) {
    return { ok: false, error: "Only an application still under review can be sent back or rejected." };
  }
  if (input.decision === "APPROVE" && !["APPLIED", "INFO_REQUESTED", "REJECTED", "APPROVED"].includes(account.status)) return { ok: false, error: "Only an application under review can be approved." };

  // Approving needs a tier: a reseller with no tier would be charged list price by accident.
  if (input.decision === "APPROVE" || input.decision === "REINSTATE") {
    const tierId = input.tierId || account.tierId;
    if (!tierId) return { ok: false, error: "Choose a pricing tier before approving." };
    const tier = await prisma.resellerTier.findUnique({ where: { id: tierId }, select: { id: true } });
    if (!tier) return { ok: false, error: "That pricing tier no longer exists." };
  }
  if (input.decision === "SUSPEND" && account.status !== "APPROVED") return { ok: false, error: "Only an approved reseller can be suspended." };
  if (input.decision === "REINSTATE" && account.status !== "SUSPENDED") return { ok: false, error: "Only a suspended reseller can be reinstated." };

  // Currency: INR always; another only while an administrator has set a rate for it, and never changed once money has moved.
  let currencyData: { billingCurrency: string; taxMode: "INDIAN_GST" | "ZERO_RATED" } | null = null;
  if (input.billingCurrency && input.billingCurrency !== account.billingCurrency) {
    if (!isQuoteCurrency(input.billingCurrency) || !ratePaise(input.billingCurrency, await currentRates())) return { ok: false, error: `No exchange rate is set for ${input.billingCurrency}. Set one under Admin, Settings first.` };
    const moved = (await prisma.resellerLedgerEntry.count({ where: { resellerId: account.id } })) + (await prisma.resellerOrder.count({ where: { resellerId: account.id } }));
    if (moved > 0) return { ok: false, error: "The billing currency cannot change once this reseller has orders or a statement." };
    // The site's rule: rupees carry GST; anything else is an export.
    currencyData = { billingCurrency: input.billingCurrency, taxMode: input.billingCurrency === "INR" ? "INDIAN_GST" : "ZERO_RATED" };
  }

  await prisma.resellerAccount.update({
    where: { id: account.id },
    data: {
      ...(currencyData ?? {}),
      status,
      ...(input.tierId ? { tierId: input.tierId } : {}),
      ...(input.creditLimitMinor !== undefined ? { creditLimitMinor: input.creditLimitMinor } : {}),
      decisionNote: input.decisionNote || null,
      ...(input.decision === "REQUEST_INFO" ? { infoRequest: input.decisionNote } : {}),
      ...(input.kycNotes !== undefined ? { kycNotes: input.kycNotes || null } : {}),
      decidedAt: new Date(),
      decidedByUserId: input.decidedByUserId,
    },
  });
  return { ok: true, status };
}

/* ───────────────────────── customers ───────────────────────── */

export async function ownCustomer(resellerId: string, customerId: string) {
  return prisma.resellerCustomer.findFirst({ where: { id: customerId, resellerId, deletedAt: null } });
}

/* ───────────────────────── placing an order ───────────────────────── */

export type PlacedOrder = { ok: true; reference: string; totalMinor: number; customerName: string; currency: string };

/**
 * Places an order. The checks run in this order, and each refuses with a plain
 * sentence: the account must be approved, the customer must be this reseller's
 * and must have accepted Microsoft's agreement, every variant must be one this
 * portal sells, and the total must fit in what is left of the credit limit.
 *
 * The credit check and the charge happen in one transaction with the reseller's
 * row locked, so two orders placed at the same instant cannot both pass a check
 * that only one of them fits.
 */
export async function placeOrder(input: {
  account: Pick<ResellerAccount, "id" | "status" | "creditLimitMinor" | "tierId" | "billingCurrency" | "taxMode">;
  placedByUserId: string;
  customerId: string;
  lines: Array<{ variantId: string; seats: number }>;
  note?: string | null;
  customerRef?: string | null;
}): Promise<PlacedOrder | OrderFailure> {
  if (input.account.status !== "APPROVED") return { ok: false, error: "Your reseller account is not active, so orders cannot be placed." };

  const customer = await ownCustomer(input.account.id, input.customerId);
  if (!customer) return { ok: false, error: "That customer was not found on your account." };
  if (!customer.agreementAcceptedAt) {
    return { ok: false, error: "Record that this customer has accepted the Microsoft customer agreement before ordering for them." };
  }

  // The same variant on two lines is one line: the seats add.
  const merged = new Map<string, number>();
  for (const line of input.lines) merged.set(line.variantId, (merged.get(line.variantId) ?? 0) + line.seats);

  const variants = await prisma.productVariant.findMany({
    where: {
      id: { in: [...merged.keys()] },
      ...publicVariantWhere,
      licenceType: { in: [...ORDERABLE_LICENCE_TYPES] },
      listPriceMinor: { gt: 0 },
      product: { status: "ACTIVE", deletedAt: null, brand: { slug: "microsoft" } },
    },
    select: { id: true, name: true, sku: true, listPriceMinor: true, salePriceMinor: true, gstRatePercent: true, product: { select: { id: true, name: true } } },
  });
  if (variants.length !== merged.size) return { ok: false, error: "One of the products is no longer available. Please reload the marketplace and try again." };

  const tier = input.account.tierId ? await prisma.resellerTier.findUnique({ where: { id: input.account.tierId }, select: { discountBps: true } }) : null;
  const discountBps = tier?.discountBps ?? 0;

  const currency = input.account.billingCurrency;
  const rates = await currentRates();
  const fxRate = isQuoteCurrency(currency) ? ratePaise(currency as QuoteCurrency, rates) : null;
  if (!fxRate) return { ok: false, error: `Pricing in ${currency} is not available right now. Please contact TechZoid.` };

  const priced: Array<{ variant: (typeof variants)[number]; line: PricedLine }> = [];
  for (const variant of variants) {
    const listUnit = inBillingCurrency(effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor), currency, rates);
    if (listUnit == null) return { ok: false, error: `Pricing in ${currency} is not available right now. Please contact TechZoid.` };
    priced.push({
      variant,
      line: priceLine({
        listUnitMinor: listUnit,
        seats: merged.get(variant.id)!,
        discountBps,
        // Indian GST applies to rupee supplies only; a supply billed abroad is an export.
        gstRatePercent: input.account.taxMode === "ZERO_RATED" ? 0 : variant.gstRatePercent,
      }),
    });
  }
  const totals = summarise(priced.map((entry) => entry.line));

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "ResellerAccount" WHERE id = ${input.account.id} FOR UPDATE`;
      const fresh = await tx.resellerAccount.findUniqueOrThrow({ where: { id: input.account.id }, select: { status: true, creditLimitMinor: true } });
      if (fresh.status !== "APPROVED") throw new Failure("Your reseller account is not active, so orders cannot be placed.");
      const used = await creditUsedMinor(input.account.id, tx);
      if (!withinCredit(fresh.creditLimitMinor, used, totals.totalMinor)) {
        throw new Failure("This order is more than the credit available on your account. Please contact TechZoid to raise your limit or settle your balance.");
      }

      const reference = publicReference("RSO");
      const order = await tx.resellerOrder.create({
        data: {
          reference,
          resellerId: input.account.id,
          customerId: customer.id,
          currency,
          fxRatePaise: currency === "INR" ? null : fxRate,
          tierDiscountBps: discountBps,
          subtotalMinor: totals.subtotalMinor,
          taxMinor: totals.taxMinor,
          totalMinor: totals.totalMinor,
          placedByUserId: input.placedByUserId,
          note: input.note || null,
          customerRef: input.customerRef || null,
          lines: {
            create: priced.map(({ variant, line }) => ({
              productId: variant.product.id,
              variantId: variant.id,
              productName: variant.product.name,
              variantName: variant.name,
              sku: variant.sku,
              seats: line.seats,
              listUnitMinor: line.listUnitMinor,
              unitMinor: line.unitMinor,
              lineMinor: line.lineMinor,
              gstRatePercent: line.gstRatePercent,
            })),
          },
          events: { create: { status: "PLACED", message: "Order placed by the reseller.", actorUserId: input.placedByUserId, actorKind: "reseller" } },
        },
        select: { id: true, reference: true },
      });
      await tx.resellerLedgerEntry.create({
        data: { resellerId: input.account.id, kind: "ORDER", amountMinor: totals.totalMinor, reference: order.reference, orderId: order.id, note: `Order ${order.reference}` },
      });
      return { ok: true as const, reference: order.reference, totalMinor: totals.totalMinor, customerName: customer.name, currency };
    });
  } catch (error) {
    if (error instanceof Failure) return { ok: false, error: error.message };
    throw error;
  }
}

class Failure extends Error {}

/* ───────────────────────── moving an order ───────────────────────── */

async function reverseCharge(tx: Prisma.TransactionClient, order: { id: string; resellerId: string; reference: string; totalMinor: number }, actorUserId: string | null, why: string) {
  const reversed = await tx.resellerLedgerEntry.findFirst({ where: { orderId: order.id, kind: "REVERSAL" }, select: { id: true } });
  if (reversed) return;
  await tx.resellerLedgerEntry.create({
    data: { resellerId: order.resellerId, kind: "REVERSAL", amountMinor: -order.totalMinor, reference: order.reference, orderId: order.id, note: why, createdByUserId: actorUserId },
  });
}

export async function cancelByReseller(input: { resellerId: string; reference: string; userId: string }): Promise<{ ok: true } | OrderFailure> {
  const order = await prisma.resellerOrder.findFirst({ where: { reference: input.reference, resellerId: input.resellerId } });
  if (!order) return { ok: false, error: "That order was not found." };
  if (!resellerMayCancel(order.status)) return { ok: false, error: "This order has already been picked up by TechZoid. Please contact us to change it." };
  await prisma.$transaction(async (tx) => {
    await tx.resellerOrder.update({ where: { id: order.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    await tx.resellerOrderEvent.create({ data: { orderId: order.id, status: "CANCELLED", message: "Order withdrawn by the reseller.", actorUserId: input.userId, actorKind: "reseller" } });
    await reverseCharge(tx, order, input.userId, `Order ${order.reference} withdrawn`);
  });
  return { ok: true };
}

export type StaffMove = {
  reference: string;
  to: ResellerOrderStatus;
  message?: string | null;
  internalNote?: string | null;
  actorUserId: string;
  /** For PROVISIONED: the Microsoft subscription reference and renewal date per line. */
  lines?: Array<{ lineId: string; subscriptionRef: string; renewsAt?: Date | null }>;
  /** Optional, any move: where the order was bought and under what number. */
  channelOrderRef?: string | null;
};

export async function moveOrder(input: StaffMove): Promise<{ ok: true; resellerId: string; statusLabel: string } | OrderFailure> {
  const order = await prisma.resellerOrder.findUnique({ where: { reference: input.reference }, include: { lines: true } });
  if (!order) return { ok: false, error: "That order was not found." };
  if (!staffMayMove(order.status, input.to)) {
    return { ok: false, error: `An order that is ${ORDER_STATUS_LABEL[order.status].toLowerCase()} cannot be moved to ${ORDER_STATUS_LABEL[input.to].toLowerCase()}.` };
  }
  if (input.to === "PROVISIONED") {
    const byId = new Map((input.lines ?? []).map((line) => [line.lineId, line]));
    const missing = order.lines.filter((line) => !(byId.get(line.id)?.subscriptionRef?.trim()));
    if (missing.length > 0) return { ok: false, error: "Enter the Microsoft subscription reference for every line before marking the order provisioned." };
  }
  if (input.to === "NEEDS_ATTENTION" && !input.message?.trim()) {
    return { ok: false, error: "Say what needs attention: the reseller will see it." };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.resellerOrder.update({
      where: { id: order.id },
      data: {
        status: input.to,
        ...(input.to === "SUBMITTED" ? { submittedAt: now } : {}),
        ...(input.to === "PROVISIONED" ? { provisionedAt: now } : {}),
        ...(input.to === "CANCELLED" ? { cancelledAt: now } : {}),
        ...(input.internalNote !== undefined ? { internalNote: input.internalNote || null } : {}),
        ...(input.channelOrderRef !== undefined ? { channelOrderRef: input.channelOrderRef || null } : {}),
      },
    });
    if (input.to === "PROVISIONED") {
      for (const line of input.lines ?? []) {
        await tx.resellerOrderLine.update({
          where: { id: line.lineId },
          data: { subscriptionRef: line.subscriptionRef.trim(), renewsAt: line.renewsAt ?? null },
        });
      }
    }
    await tx.resellerOrderEvent.create({
      data: { orderId: order.id, status: input.to, message: input.message?.trim() || ORDER_STATUS_LABEL[input.to], actorUserId: input.actorUserId, actorKind: "staff" },
    });
    if (input.to === "CANCELLED") await reverseCharge(tx, order, input.actorUserId, `Order ${order.reference} cancelled by TechZoid`);
  });
  return { ok: true, resellerId: order.resellerId, statusLabel: ORDER_STATUS_LABEL[input.to] };
}

/* ───────────────────────── the ledger ───────────────────────── */

export async function recordLedgerEntry(input: {
  resellerId: string;
  kind: "PAYMENT" | "ADJUSTMENT";
  /** Rupees as typed: positive is owed to TechZoid, negative reduces what is owed. A payment is always entered as a positive amount received. */
  amountRupees: number;
  reference?: string | null;
  note: string;
  createdByUserId: string;
}) {
  const paise = Math.round(input.amountRupees * 100);
  const signed = input.kind === "PAYMENT" ? -Math.abs(paise) : paise;
  return prisma.resellerLedgerEntry.create({
    data: { resellerId: input.resellerId, kind: input.kind, amountMinor: signed, reference: input.reference || null, note: input.note, createdByUserId: input.createdByUserId },
  });
}


/* ───────────────────────── channels ───────────────────────── */

export async function updateChannel(input: {
  reference: string;
  channel: "MANUAL" | "PARTNER_CENTER" | "INGRAM" | "SAVEX";
  channelOrderRef?: string | null;
  /** Cost per seat in rupees, by line id. Blank means unknown. */
  costs?: Record<string, number | null>;
  actorUserId: string;
}): Promise<{ ok: true } | OrderFailure> {
  const order = await prisma.resellerOrder.findUnique({ where: { reference: input.reference }, include: { lines: { select: { id: true } } } });
  if (!order) return { ok: false, error: "That order was not found." };
  const valid = new Set(order.lines.map((l) => l.id));
  await prisma.$transaction(async (tx) => {
    await tx.resellerOrder.update({ where: { id: order.id }, data: { channel: input.channel, channelOrderRef: input.channelOrderRef || null } });
    for (const [lineId, rupees] of Object.entries(input.costs ?? {})) {
      if (!valid.has(lineId)) continue;
      await tx.resellerOrderLine.update({ where: { id: lineId }, data: { costUnitMinor: rupees == null ? null : Math.round(rupees * 100) } });
    }
  });
  return { ok: true };
}

/* ───────────────────────── change requests ───────────────────────── */

export async function requestChange(input: {
  resellerId: string;
  userId: string;
  lineId: string;
  kind: "REDUCE_SEATS" | "CANCEL" | "RENEW" | "OTHER";
  seats?: number | null;
  note?: string | null;
}): Promise<{ ok: true; orderReference: string } | OrderFailure> {
  const line = await prisma.resellerOrderLine.findFirst({ where: { id: input.lineId, order: { resellerId: input.resellerId, status: "PROVISIONED" } }, include: { order: { select: { id: true, reference: true } } } });
  if (!line) return { ok: false, error: "That subscription was not found, or is not provisioned yet." };
  if (input.kind === "REDUCE_SEATS" && (!input.seats || input.seats < 1 || input.seats >= line.seats)) {
    return { ok: false, error: `Enter the number of seats you want to end up with, between 1 and ${line.seats - 1}.` };
  }
  const open = await prisma.resellerChangeRequest.count({ where: { lineId: line.id, status: "OPEN" } });
  if (open > 0) return { ok: false, error: "There is already an open request for this subscription. We will reply to it first." };
  await prisma.resellerChangeRequest.create({
    data: { resellerId: input.resellerId, orderId: line.order.id, lineId: line.id, kind: input.kind, seats: input.kind === "REDUCE_SEATS" ? input.seats : null, note: input.note || null, requestedByUserId: input.userId },
  });
  return { ok: true, orderReference: line.order.reference };
}

export async function resolveChange(input: { id: string; outcome: "DONE" | "REJECTED"; resolution: string; actorUserId: string }): Promise<{ ok: true; resellerId: string; orderReference: string } | OrderFailure> {
  const request = await prisma.resellerChangeRequest.findUnique({ where: { id: input.id }, include: { order: { select: { reference: true } } } });
  if (!request) return { ok: false, error: "That request no longer exists." };
  if (request.status !== "OPEN") return { ok: false, error: "That request has already been answered." };
  await prisma.resellerChangeRequest.update({ where: { id: request.id }, data: { status: input.outcome, resolution: input.resolution, resolvedAt: new Date(), resolvedByUserId: input.actorUserId } });
  await prisma.resellerOrderEvent.create({ data: { orderId: request.orderId, message: `Change request (${request.kind.toLowerCase().replace("_", " ")}) ${input.outcome === "DONE" ? "completed" : "declined"}: ${input.resolution}`, actorUserId: input.actorUserId, actorKind: "staff" } });
  return { ok: true, resellerId: request.resellerId, orderReference: request.order.reference };
}

/* ───────────────────────── reports ───────────────────────── */

/** Reseller's own sales by month (last 12) and by customer, excluding cancelled orders. */
export async function salesReport(resellerId: string) {
  const since = new Date();
  since.setMonth(since.getMonth() - 11, 1);
  since.setHours(0, 0, 0, 0);
  const orders = await prisma.resellerOrder.findMany({
    where: { resellerId, status: { not: "CANCELLED" }, placedAt: { gte: since } },
    select: { placedAt: true, subtotalMinor: true, customer: { select: { id: true, name: true } } },
  });
  const byMonth = new Map<string, number>();
  const byCustomer = new Map<string, { name: string; totalMinor: number; orders: number }>();
  for (const order of orders) {
    const key = `${order.placedAt.getFullYear()}-${String(order.placedAt.getMonth() + 1).padStart(2, "0")}`;
    byMonth.set(key, (byMonth.get(key) ?? 0) + order.subtotalMinor);
    const entry = byCustomer.get(order.customer.id) ?? { name: order.customer.name, totalMinor: 0, orders: 0 };
    entry.totalMinor += order.subtotalMinor;
    entry.orders += 1;
    byCustomer.set(order.customer.id, entry);
  }
  return {
    months: [...byMonth.entries()].sort().map(([month, totalMinor]) => ({ month, totalMinor })),
    customers: [...byCustomer.values()].sort((a, b) => b.totalMinor - a.totalMinor),
  };
}
