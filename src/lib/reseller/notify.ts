import "server-only";

import { prisma } from "@/lib/db";
import { notifyResellerOrderUpdate } from "@/lib/emails/reseller";

/**
 * Tells the reseller about an update to one order.
 *
 * Every change a reseller can see on an order goes through here, so the rule
 * "each update is emailed" lives in one place rather than being remembered at
 * each call site. Recipients are the reseller's contact and the person who
 * placed the order, once each. A mail failure is logged by the mailer and never
 * undoes the update, which has already been recorded.
 */
export async function emailOrderUpdate(reference: string, headline: string, message?: string | null, details?: Array<[string, string]>) {
  const order = await prisma.resellerOrder.findUnique({
    where: { reference },
    select: { reseller: { select: { contactEmail: true, contactName: true } }, placedByUserId: true },
  });
  if (!order) return;
  const placer = await prisma.user.findUnique({ where: { id: order.placedByUserId }, select: { email: true, name: true } });
  await notifyResellerOrderUpdate({
    reference,
    headline,
    message,
    details,
    recipients: [{ email: order.reseller.contactEmail, name: order.reseller.contactName }, ...(placer ? [{ email: placer.email, name: placer.name ?? "there" }] : [])],
  });
}
