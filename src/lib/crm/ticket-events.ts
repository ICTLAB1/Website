import "server-only";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { recordCrmEvent, deliverPendingCrmEvents } from "@/lib/crm/outbox";

/**
 * Telling the sales team's CRM about a ticket raised here.
 *
 * A customer raises a ticket in their account on this site. The team works
 * it on the CRM — that is where the queue is, where the SLA clocks run, and
 * where somebody is actually looking. Until this existed the two systems
 * each kept their own tickets and neither knew about the other, so a
 * customer was told we had their ticket while nobody there had seen it.
 *
 * ── WHAT IS SENT ─────────────────────────────────────────────────────
 *
 * What the customer wrote, and who they are: subject, description,
 * category, name, e-mail, company. Nothing else.
 *
 * NOT priority, and NOT status. Those belong to the desk. A ticket
 * arriving there marked "urgent" because a customer chose it would
 * outrank every ticket the team has already triaged — and every customer
 * would soon learn to choose it.
 *
 * ── WHY FAILING HERE NEVER FAILS THE TICKET ──────────────────────────
 *
 * The ticket is already saved and the customer has already been told we
 * have it. If the CRM is unreachable the event stays in the outbox and is
 * retried; nothing about that is the customer's problem, so none of it is
 * allowed to turn into an error on their screen.
 */

/** A ticket the customer has just raised. */
export async function queueTicketForCrm(reference: string): Promise<void> {
  try {
    const ticket = await prisma.supportTicket.findUnique({
      where: { reference },
      select: {
        reference: true,
        subject: true,
        category: true,
        message: true,
        user: { select: { name: true, email: true, phone: true } },
        company: { select: { name: true } },
      },
    });
    if (!ticket) return;

    await prisma.$transaction(async (tx) => {
      await recordCrmEvent(tx, {
        kind: "support.ticket_raised",
        entityType: "SupportTicket",
        entityId: ticket.reference,
        data: {
          reference: ticket.reference,
          subject: ticket.subject,
          category: ticket.category,
          message: ticket.message,
          company: ticket.company?.name ?? "",
          contact: {
            name: ticket.user?.name ?? "",
            email: ticket.user?.email ?? "",
            phone: ticket.user?.phone ?? "",
          },
        },
      });
    });

    /* Nudged rather than awaited. A ticket is the one moment a customer is
       watching the screen, and the CRM's response time is not theirs to
       wait for. The scheduled delivery picks it up regardless. */
    void deliverPendingCrmEvents(5).catch(() => undefined);
  } catch (error) {
    logger.error("crm_ticket_queue_failed", { reference, error: String(error) });
  }
}

/** The customer's own reply, typed here. */
export async function queueTicketReplyForCrm(input: {
  reference: string;
  body: string;
  authorName?: string | null;
}): Promise<void> {
  try {
    await prisma.$transaction(async (tx) => {
      await recordCrmEvent(tx, {
        kind: "support.ticket_replied",
        entityType: "SupportTicket",
        entityId: input.reference,
        data: {
          reference: input.reference,
          message: input.body,
          authorName: input.authorName ?? "",
        },
      });
    });
    void deliverPendingCrmEvents(5).catch(() => undefined);
  } catch (error) {
    logger.error("crm_ticket_reply_queue_failed", { reference: input.reference, error: String(error) });
  }
}
