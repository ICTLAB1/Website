import "server-only";

import { prisma } from "@/lib/db";
import { publicReference } from "@/lib/auth/tokens";
import { attributionLines } from "@/lib/attribution";
import { crmSite } from "@/lib/region-server";
import { leadSourceRecord } from "@/lib/lead-source-record";
import { queueEnquiryForCrm } from "@/lib/crm/lead-events";
import { notifyInternal } from "@/lib/mail";
import { sendAcknowledgement } from "@/lib/emails/acknowledgement";
import { logger } from "@/lib/logger";
import type { Requirement, RequirementLine } from "@/lib/rfq";
import type { Prisma } from "@prisma/client";

/**
 * A requirement described rather than picked.
 *
 * The enquiry basket assumes the customer already knows which products they
 * want, which is true of licence renewals and almost never true of anything
 * else. "Fifty laptops for the sales team, 16 GB, by the end of the quarter" is
 * how procurement actually starts, and until now this site had nowhere to put
 * it — so that customer either guessed at the catalogue or rang somebody.
 *
 * Stored as an `Enquiry` rather than as a new model on purpose: it goes through
 * the same statuses, becomes the same quotation, and appears in the same list
 * as everything else. A parallel pipeline for requirements would double every
 * screen and split the sales team's attention across two inboxes.
 */

export type RequirementContact = {
  contactName: string;
  /** Empty for a call-back request, which asks for a name and a mobile number and nothing else. */
  contactEmail: string;
  contactPhone: string;
  /** "Not given" where the visitor was not asked; the column cannot be empty. */
  companyName: string;
  gstin?: string | null;
  city?: string | null;
  country?: string | null;
};

export type RequirementResult = { ok: true; reference: string } | { ok: false; message: string };

export async function createRequirement(
  requirement: Requirement,
  contact: RequirementContact,
  context: { userId?: string | null; companyId?: string | null; kind?: "REQUIREMENT" | "BOQ" },
): Promise<RequirementResult> {
  if (requirement.lines.length === 0) {
    return { ok: false, message: "Add at least one line to your requirement." };
  }

  const reference = publicReference("ENQ");
  const site = await crmSite();

  /*
   * The summary that goes in `requirements`.
   *
   * Duplication with the JSON payload, deliberately: every existing screen,
   * email and export reads that text column, and a requirement that renders as
   * an empty enquiry everywhere except one new page would be worse than one
   * that is slightly redundant. The JSON is the structured truth; this is the
   * sentence.
   */
  const summary = describeRequirement(requirement);

  const enquiry = await prisma.enquiry.create({
    data: {
      reference,
      kind: context.kind ?? "REQUIREMENT",
      status: "SUBMITTED",
      submittedAt: new Date(),
      requirement: requirement as unknown as Prisma.InputJsonValue,
      contactName: contact.contactName,
      contactEmail: contact.contactEmail,
      contactPhone: contact.contactPhone,
      companyName: contact.companyName,
      gstin: contact.gstin || null,
      city: contact.city || null,
      country: contact.country || "India",
      requirements: summary,
      // The quantity a requirement is really about is per line; the top-level
      // count exists for the basket and is left alone rather than guessed at.
      userId: context.userId ?? null,
      companyId: context.companyId ?? null,
      ...leadSourceRecord(requirement.attribution, site).columns,
    },
    select: { reference: true },
  });

  logger.info("requirement_created", {
    reference: enquiry.reference,
    lines: requirement.lines.length,
    needsReview: requirement.lines.filter((line) => line.needsReview).length,
  });

  // The CRM hears about it as a new lead; best-effort, see `lead-events`.
  void queueEnquiryForCrm(enquiry.reference, context.kind === "BOQ" ? "boq" : "requirement");

  // Best-effort, after the record exists: a mail failure must not lose a
  // requirement somebody spent ten minutes writing.
  void notify(enquiry.reference, requirement, contact, site).catch((error) => {
    logger.error("requirement_notification_failed", {
      reference: enquiry.reference,
      message: error instanceof Error ? error.message : String(error),
    });
  });

  return { ok: true, reference: enquiry.reference };
}

/** One line as a sentence, e.g. "50 × laptops — Core Ultra 7, 16 GB, 512 GB". */
export function describeLine(line: RequirementLine): string {
  const specs = [
    line.processor,
    line.memory,
    line.storage,
    line.display,
    line.graphics,
    line.operatingSystem,
  ].filter((value): value is string => Boolean(value && value.trim()));

  const brands = line.brands.length > 0 ? ` (${line.brands.join(", ")})` : "";
  const detail = specs.length > 0 ? ` — ${specs.join(", ")}` : "";
  const note = line.note ? ` — ${line.note}` : "";

  const quantity = line.omitQuantity ? "" : `${line.quantity} × `;
  return `${quantity}${line.description}${brands}${detail}${note}`;
}

/** Country, customer type, currency and users, for a lead from the international page. */
export function internationalLines(requirement: Requirement): string[] {
  const info = requirement.international;
  if (!info) return [];
  return [
    `Country: ${info.country}`,
    `Customer type: ${info.customerType}`,
    `Preferred currency: ${info.currency}`,
    `Number of users: ${info.users}`,
  ];
}

/** The whole requirement as text, for the columns and emails that hold text. */
export function describeRequirement(requirement: Requirement): string {
  const parts = [requirement.lines.map((line) => `• ${describeLine(line)}`).join("\n")];

  const facts = [
    requirement.contactDesignation ? `Contact's designation: ${requirement.contactDesignation}` : null,
    requirement.requiredBy ? `Required by: ${requirement.requiredBy}` : null,
    requirement.deliveryLocation ? `Deliver to: ${requirement.deliveryLocation}` : null,
    requirement.budgetNote ? `Indicative budget: ${requirement.budgetNote}` : null,
  ].filter((line): line is string => line !== null);

  if (facts.length > 0) parts.push(facts.join("\n"));
  if (requirement.context) parts.push(requirement.context);
  const international = internationalLines(requirement);
  if (international.length > 0) parts.push(international.join("\n"));
  const campaign = attributionLines(requirement.attribution);
  if (campaign.length > 0) parts.push(campaign.join("\n"));

  return parts.join("\n\n");
}

async function notify(
  reference: string,
  requirement: Requirement,
  contact: RequirementContact,
  site?: string,
): Promise<void> {
  const lines = requirement.lines.map((line) => `  • ${describeLine(line)}`).join("\n");
  const review = requirement.lines.filter((line) => line.needsReview).length;

  await notifyInternal({
    replyTo: contact.contactEmail || undefined,
    subject: `New requirement ${reference} — ${contact.companyName}`,
    text: [
      `Requirement reference: ${reference}`,
      ...leadSourceRecord(requirement.attribution, site).lines,
      ...internationalLines(requirement),
      "",
      `Company:   ${contact.companyName}`,
      `Contact:   ${contact.contactName}`,
      requirement.contactDesignation ? `Role:      ${requirement.contactDesignation}` : null,
      `Email:     ${contact.contactEmail || "not given"}`,
      `Phone:     ${contact.contactPhone}`,
      contact.gstin ? `GSTIN:     ${contact.gstin}` : null,
      "",
      "What they need:",
      lines,
      "",
      requirement.requiredBy ? `Required by: ${requirement.requiredBy}` : null,
      requirement.deliveryLocation ? `Deliver to: ${requirement.deliveryLocation}` : null,
      requirement.budgetNote ? `Indicative budget: ${requirement.budgetNote}` : null,
      requirement.context ? `\nContext:\n${requirement.context}` : null,
      ...(attributionLines(requirement.attribution).length > 0
        ? ["", ...attributionLines(requirement.attribution)]
        : []),
      review > 0
        ? `\n${review} line(s) came from an uploaded document and have not been confirmed by the customer. Check them before quoting.`
        : null,
    ]
      .filter((line) => line !== null)
      .join("\n"),
  });

  // A call-back request has no email address, so there is nobody to send an acknowledgement to.
  if (!contact.contactEmail) return;

  await sendAcknowledgement({
    kind: "requirement",
    to: contact.contactEmail,
    name: contact.contactName,
    reference,
    lines: requirement.lines.map((line) => ({ name: describeLine(line).replace(/^\d+\s×\s/, ""), quantity: line.quantity })),
    details: [
      ["Organisation", contact.companyName],
      ["Required by", requirement.requiredBy ?? null],
      ["Deliver to", requirement.deliveryLocation ?? null],
    ],
  });
}
