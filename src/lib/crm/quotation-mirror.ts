import { z } from "zod";

import { prisma } from "@/lib/db";

/**
 * A quotation from the CRM, stored read-only.
 *
 * The CRM sends a quotation's current state whenever it changes (see its
 * `website-quotes-push`). Three rules keep that safe to receive:
 *
 * - **Newest wins.** `updatedAt` travels with it, and an older delivery never
 *   replaces a newer one — a retry of yesterday's "Sent" must not undo today's
 *   "Accepted".
 * - **Bounded.** Every text field is capped, the line list is capped, and money
 *   is whole minor units. A sender cannot make a row of unbounded size.
 * - **Linked by what we already know, never by what we are told.** The CRM's
 *   `dealId` is an enquiry reference; it is looked up, not trusted. Without a
 *   match the quotation is kept but belongs to nobody, and so shows in no one's
 *   account. Matching by the customer's e-mail is allowed only to a verified
 *   account, so typing someone else's address into a CRM record cannot hand
 *   their quotations to a stranger.
 */

const text = (max: number) => z.string().trim().max(max).optional().nullable();
const money = z.number().finite();

const line = z.object({
  id: z.string().max(64).optional(),
  desc: text(500),
  subDesc: text(500),
  brand: text(120),
  sku: text(120),
  hsn: text(40),
  qty: z.number().finite().optional(),
  unit: text(40),
  rate: z.number().finite().optional(),
  disc: z.number().finite().optional(),
  gst: z.number().finite().optional(),
});

export const quotationPayloadSchema = z.object({
  crmQuoteId: z.string().trim().min(1).max(64),
  dealId: z.string().trim().max(120).optional().nullable(),
  withdrawn: z.boolean().optional(),
  updatedAt: z.number().finite(),
  customer: z
    .object({ email: text(200), company: text(200), contact: text(120) })
    .partial()
    .optional(),
  quotation: z
    .object({
      number: z.string().trim().min(1).max(80),
      status: z.string().trim().min(1).max(40),
      date: text(40),
      validUntil: text(40),
      subject: text(300),
      currency: text(8),
      taxType: text(40),
      referenceNo: text(120),
      paymentTerms: text(500),
      deliveryTerms: text(500),
      preparedBy: text(120),
      intro: text(4000),
      footer: text(4000),
      terms: z.array(z.string().max(500)).max(40).optional(),
      items: z.array(line).max(300).optional(),
    })
    .optional(),
  totals: z.object({ taxable: money, tax: money, grand: money }).optional(),
});

export type QuotationPayload = z.infer<typeof quotationPayloadSchema>;

/** Rupees (or any major unit) to whole minor units, without float drift. */
export function toMinor(amount: number | undefined): number {
  return Math.max(0, Math.round((amount ?? 0) * 100));
}

export type MirrorResult = "stored" | "stale" | "withdrawn" | "ignored";

export async function mirrorQuotation(payload: QuotationPayload): Promise<MirrorResult> {
  const stamp = new Date(payload.updatedAt);
  const existing = await prisma.crmQuotation.findUnique({
    where: { crmQuoteId: payload.crmQuoteId },
    select: { id: true, crmUpdatedAt: true },
  });
  if (existing && existing.crmUpdatedAt.getTime() > stamp.getTime()) return "stale";

  if (payload.withdrawn) {
    if (!existing) return "ignored";
    await prisma.crmQuotation.update({
      where: { id: existing.id },
      data: { withdrawnAt: new Date(), crmUpdatedAt: stamp },
    });
    return "withdrawn";
  }

  const q = payload.quotation;
  if (!q) return "ignored";

  const email = payload.customer?.email?.trim().toLowerCase() || null;

  // By the enquiry reference first: it is a record this site created.
  const enquiry = payload.dealId
    ? await prisma.enquiry.findUnique({
        where: { reference: payload.dealId },
        select: { id: true, userId: true, companyId: true },
      })
    : null;

  let userId = enquiry?.userId ?? null;
  const companyId = enquiry?.companyId ?? null;
  if (!userId && !companyId && email) {
    const account = await prisma.user.findUnique({
      where: { email },
      select: { id: true, emailVerified: true },
    });
    if (account?.emailVerified) userId = account.id;
  }

  const data = {
    number: q.number,
    status: q.status,
    issuedOn: q.date ?? null,
    validUntil: q.validUntil ?? null,
    subject: q.subject ?? null,
    currency: (q.currency || "INR").toUpperCase().slice(0, 8),
    taxType: q.taxType ?? null,
    referenceNo: q.referenceNo ?? null,
    paymentTerms: q.paymentTerms ?? null,
    deliveryTerms: q.deliveryTerms ?? null,
    preparedBy: q.preparedBy ?? null,
    intro: q.intro ?? null,
    footer: q.footer ?? null,
    terms: q.terms ?? [],
    items: q.items ?? [],
    taxableMinor: BigInt(toMinor(payload.totals?.taxable)),
    taxMinor: BigInt(toMinor(payload.totals?.tax)),
    totalMinor: BigInt(toMinor(payload.totals?.grand)),
    customerEmail: email,
    customerCompany: payload.customer?.company?.trim() || null,
    enquiryId: enquiry?.id ?? null,
    userId,
    companyId,
    crmUpdatedAt: stamp,
    withdrawnAt: null,
  };

  await prisma.crmQuotation.upsert({
    where: { crmQuoteId: payload.crmQuoteId },
    create: { crmQuoteId: payload.crmQuoteId, ...data },
    update: data,
  });
  return "stored";
}
