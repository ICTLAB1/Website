import "server-only";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { deliverPendingCrmEvents, recordCrmEvent } from "@/lib/crm/outbox";

/**
 * A website enquiry, told to the CRM as a new lead.
 *
 * ## One event, in the vocabulary the CRM already understands
 *
 * The CRM files a `deal.created` under `data.dealId`, creating a customer at
 * the "lead" stage. The enquiry's own reference is that key, so the deal a
 * salesperson later makes from this enquiry (see `deal-service`) lands on the
 * same CRM record rather than creating a second one.
 *
 * ## Best-effort, and never in the customer's way
 *
 * Recorded after the enquiry exists, and a failure is logged, not thrown: a
 * customer who has just sent a requirement must not see an error because the
 * CRM is down. The event stays in the outbox and the CRM's own one-minute pull
 * picks it up regardless, so a failed push here delays a lead by a minute at
 * most.
 */

export type LeadSourceInput = {
  /** `ENQ-…` for an enquiry or requirement, `TKT-…` for a contact message. */
  reference: string;
  kind: "enquiry" | "requirement" | "boq" | "contact";
  company: string | null;
  contact: string;
  email: string;
  phone: string | null;
  city?: string | null;
  country?: string | null;
  gstin?: string | null;
  /** What they asked for, as text. Bounded: the CRM shows it as a first note. */
  note?: string | null;
  leadSourceLabel?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  gclid?: string | null;
  fbclid?: string | null;
  referrer?: string | null;
  landingPage?: string | null;
};

export function leadEventData(input: LeadSourceInput): Record<string, unknown> {
  const clean = (value: string | null | undefined) => (value && value.trim() ? value.trim() : undefined);
  const data: Record<string, unknown> = {
    dealId: input.reference,
    enquiryId: input.reference,
    reference: input.reference,
    leadKind: input.kind,
    stage: "lead",
    company: clean(input.company),
    contact: clean(input.contact),
    email: clean(input.email),
    phone: clean(input.phone),
    city: clean(input.city),
    country: clean(input.country),
    gstin: clean(input.gstin),
    note: clean(input.note)?.slice(0, 1500),
    // The CRM's "Source" column reads `source`.
    source: clean(input.leadSourceLabel) ?? "Website",
    lead_source_label: clean(input.leadSourceLabel),
    utm_source: clean(input.utmSource),
    utm_medium: clean(input.utmMedium),
    utm_campaign: clean(input.utmCampaign),
    utm_term: clean(input.utmTerm),
    utm_content: clean(input.utmContent),
    gclid: clean(input.gclid),
    fbclid: clean(input.fbclid),
    referrer: clean(input.referrer),
    landing_page: clean(input.landingPage),
  };
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
}

/** Queues the event and nudges delivery. Never throws. */
export async function queueLeadForCrm(input: LeadSourceInput): Promise<void> {
  try {
    await prisma.$transaction((tx) =>
      recordCrmEvent(tx, {
        kind: "deal.created",
        entityType: input.kind === "contact" ? "SupportTicket" : "Enquiry",
        entityId: input.reference,
        data: leadEventData(input),
      }),
    );
  } catch (error) {
    logger.error("crm_lead_event_failed", {
      reference: input.reference,
      message: error instanceof Error ? error.message : String(error),
    });
    return;
  }

  // Straight away, so the usual case is seconds rather than a scheduler's
  // next tick. Whatever this misses, the scheduled pass and the CRM's pull
  // collect.
  void deliverPendingCrmEvents(5).catch(() => undefined);
}

/** Reads an enquiry back and queues it. Used by the services that create one. */
export async function queueEnquiryForCrm(reference: string, kind: LeadSourceInput["kind"]): Promise<void> {
  const row = await prisma.enquiry.findUnique({
    where: { reference },
    select: {
      reference: true,
      companyName: true,
      contactName: true,
      contactEmail: true,
      contactPhone: true,
      city: true,
      country: true,
      gstin: true,
      requirements: true,
      leadSourceLabel: true,
      utmSource: true,
      utmMedium: true,
      utmCampaign: true,
      utmTerm: true,
      utmContent: true,
      gclid: true,
      fbclid: true,
      referrer: true,
      landingPage: true,
    },
  });
  if (!row) return;

  await queueLeadForCrm({
    reference: row.reference,
    kind,
    // "Not given" is what the website stores where no company was asked for; the CRM should not file a customer under it.
    company: row.companyName === "Not given" ? null : row.companyName,
    contact: row.contactName,
    email: row.contactEmail,
    phone: row.contactPhone,
    city: row.city,
    country: row.country,
    gstin: row.gstin,
    note: row.requirements,
    leadSourceLabel: row.leadSourceLabel,
    utmSource: row.utmSource,
    utmMedium: row.utmMedium,
    utmCampaign: row.utmCampaign,
    utmTerm: row.utmTerm,
    utmContent: row.utmContent,
    gclid: row.gclid,
    fbclid: row.fbclid,
    referrer: row.referrer,
    landingPage: row.landingPage,
  });
}
