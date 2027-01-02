import { z } from "zod";

import { prisma } from "@/lib/db";

/**
 * What the sales team's CRM has done with a ticket raised here.
 *
 * The customer raises a ticket in their account and watches it here. The
 * team works it on the CRM. This is the half that keeps what the customer
 * sees honest — without it they would be watching a ticket that never
 * changed while somebody was busy answering it somewhere else.
 *
 * ── THE RULES, AND WHY EACH ONE IS A "NO" ────────────────────────────
 *
 * **Newest wins.** `updatedAt` travels with the delivery and an older one
 * never replaces a newer. Deliveries arrive late and out of order, because
 * that is what a retrying sender does; without this, a retry of "we are
 * looking at it" silently undoes "resolved".
 *
 * **The subject and the description are never touched.** The customer wrote
 * them. A round trip that can edit what somebody said is a round trip that
 * will eventually do it.
 *
 * **WAITING_ON_CUSTOMER survives.** That status exists here and not on the
 * CRM, where it is simply `in_progress`. So a push saying IN_PROGRESS is
 * refused when the ticket already says WAITING_ON_CUSTOMER: both mean the
 * same thing there, and only one of them tells the customer they are the
 * one holding it up. The CRM sends WAITING_ON_CUSTOMER back unchanged when
 * it knows — this is the belt to that's braces.
 *
 * **A reply is stored once.** The CRM pushes a ticket's whole visible
 * thread every time anything about it changes, so the reply's own id is
 * what stops the customer seeing us say the same thing ten times.
 *
 * **Replies arrive already filtered.** The CRM never sends an internal
 * note; nothing here depends on that, because nothing here would know the
 * difference. It is stated so that anybody reading this file knows where
 * to look.
 */

const text = (max: number) => z.string().trim().max(max).optional().nullable();

const reply = z.object({
  id: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4_000),
  authorName: text(200),
  createdAt: text(40),
});

export const ticketPayloadSchema = z.object({
  /** Our reference. The CRM echoes what we sent it. */
  websiteRef: z.string().trim().min(1).max(64),
  /** Theirs, so the customer can quote either. */
  crmReference: text(64),
  updatedAt: z.number().finite(),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED"]).nullable().optional(),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).nullable().optional(),
  firstReplyAt: text(40),
  resolvedAt: text(40),
  respondBy: text(40),
  resolveBy: text(40),
  /* Bounded. A sender cannot make one delivery into an unbounded write. */
  replies: z.array(reply).max(200).optional(),
});

export type TicketPayload = z.infer<typeof ticketPayloadSchema>;

const date = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? null : at;
};

export type MirrorResult =
  | { status: "applied"; reference: string; repliesAdded: number }
  | { status: "stale"; reference: string }
  | { status: "unknown"; reference: string };

/**
 * Apply one `ticket.upsert`.
 *
 * Never creates a ticket. A ticket that does not exist here is one the CRM
 * raised on its own — by phone, by e-mail, in the office — and publishing
 * it into an account area the caller may not even have is a surprise, not
 * a feature. It is reported as unknown and ignored.
 */
export async function mirrorTicket(payload: TicketPayload): Promise<MirrorResult> {
  const existing = await prisma.supportTicket.findUnique({
    where: { reference: payload.websiteRef },
    select: { id: true, status: true, crmStampMs: true },
  });

  if (!existing) return { status: "unknown", reference: payload.websiteRef };

  /* Older than what we already hold. Dropped, not applied. */
  if (existing.crmStampMs !== null && existing.crmStampMs >= BigInt(Math.trunc(payload.updatedAt))) {
    return { status: "stale", reference: payload.websiteRef };
  }

  /* WAITING_ON_CUSTOMER outranks an incoming IN_PROGRESS. See above. */
  const incoming = payload.status ?? null;
  const status =
    incoming === "IN_PROGRESS" && existing.status === "WAITING_ON_CUSTOMER"
      ? "WAITING_ON_CUSTOMER"
      : incoming;

  const replies = payload.replies ?? [];

  const added = await prisma.$transaction(async (tx) => {
    await tx.supportTicket.update({
      where: { id: existing.id },
      data: {
        crmReference: payload.crmReference?.trim() || undefined,
        crmStampMs: BigInt(Math.trunc(payload.updatedAt)),
        crmSyncedAt: new Date(),
        ...(status ? { status } : {}),
        ...(payload.priority ? { priority: payload.priority } : {}),
        ...(date(payload.firstReplyAt) ? { firstReplyAt: date(payload.firstReplyAt)! } : {}),
        /* Cleared as well as set: a ticket the customer reopened is no
           longer resolved, and leaving the old timestamp there would make
           every response-time figure that reads it wrong. */
        resolvedAt: date(payload.resolvedAt),
      },
    });

    if (!replies.length) return 0;

    /* `skipDuplicates` against the unique crmEventId is what makes a push
       of the whole thread idempotent. */
    const result = await tx.ticketMessage.createMany({
      data: replies.map((r) => ({
        ticketId: existing.id,
        body: r.body,
        fromStaff: true,
        crmEventId: r.id,
        ...(date(r.createdAt) ? { createdAt: date(r.createdAt)! } : {}),
      })),
      skipDuplicates: true,
    });
    return result.count;
  });

  return { status: "applied", reference: payload.websiteRef, repliesAdded: added };
}
