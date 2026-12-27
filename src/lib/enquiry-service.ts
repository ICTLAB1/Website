import "server-only";
import type { z } from "zod";
import { attributionLines, type Attribution } from "@/lib/attribution";
import { leadSourceRecord } from "@/lib/lead-source-record";
import { queueEnquiryForCrm } from "@/lib/crm/lead-events";
import { prisma } from "@/lib/db";
import { publicReference } from "@/lib/auth/tokens";
import { crmSite } from "@/lib/region-server";
import { resolveVariantsBySku } from "@/lib/queries/catalogue";
import { notifyInternal } from "@/lib/mail";
import { sendAcknowledgement } from "@/lib/emails/acknowledgement";
import { absoluteUrl } from "@/lib/seo";
import { logger } from "@/lib/logger";
import type { enquirySchema } from "@/lib/validation";

/**
 * Enquiry submission.
 *
 * The client sends only SKUs and quantities. Product names, prices and brand
 * details are re-read from the catalogue here, so nothing a user can edit in
 * the browser reaches the stored enquiry.
 */

export type EnquiryInput = z.infer<typeof enquirySchema>;

export type EnquiryResult =
  | { ok: true; reference: string }
  | { ok: false; reason: "no_valid_items"; message: string };

/**
 * The requirements text with the campaign appended, so the admin screen and the
 * CRM record — which show this column — say where the enquiry came from.
 */
function withCampaign(requirements: string | undefined, attribution: Attribution | undefined) {
  const campaign = attributionLines(attribution);
  const parts = [requirements?.trim(), campaign.length > 0 ? campaign.join("\n") : undefined];
  const text = parts.filter(Boolean).join("\n\n");
  return text || null;
}

export async function createEnquiry(
  input: EnquiryInput,
  context: { userId?: string | null; companyId?: string | null },
): Promise<EnquiryResult> {
  const requestedSkus = [...new Set(input.items.map((item) => item.sku))];
  const variants = await resolveVariantsBySku(requestedSkus);

  if (variants.length === 0) {
    return {
      ok: false,
      reason: "no_valid_items",
      message:
        "None of the products in your enquiry are still available. Please review your basket and try again.",
    };
  }

  const bySku = new Map(variants.map((variant) => [variant.sku, variant]));

  // Line items are rebuilt from catalogue rows, never from the request body.
  const items = input.items
    .map((item) => {
      const variant = bySku.get(item.sku);
      if (!variant) return null;
      return {
        productId: variant.product.id,
        variantId: variant.id,
        productName: `${variant.product.name} — ${variant.name}`,
        sku: variant.sku,
        quantity: Math.min(100_000, Math.max(1, Math.floor(item.quantity))),
        note: item.note?.slice(0, 500) ?? null,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (items.length === 0) {
    return {
      ok: false,
      reason: "no_valid_items",
      message:
        "None of the products in your enquiry are still available. Please review your basket and try again.",
    };
  }

  const reference = publicReference("ENQ");
  const site = await crmSite();

  const enquiry = await prisma.enquiry.create({
    data: {
      reference,
      contactName: input.contactName,
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
      companyName: input.companyName,
      gstin: input.gstin || null,
      country: input.country || "India",
      city: input.city || null,
      userCount: input.userCount ?? null,
      requirements: withCampaign(input.requirements, input.attribution),
      timeline: input.timeline,
      userId: context.userId ?? null,
      companyId: context.companyId ?? null,
      ...leadSourceRecord(input.attribution, site).columns,
      items: { create: items },
    },
    select: { id: true, reference: true },
  });

  logger.info("enquiry_created", {
    reference: enquiry.reference,
    itemCount: items.length,
    // The contact's email is deliberately not logged.
  });

  // The CRM hears about it as a new lead; best-effort, see `lead-events`.
  void queueEnquiryForCrm(enquiry.reference, "enquiry");

  // Notifications are best-effort: a mail failure must not fail the submission,
  // because the enquiry is already safely stored.
  void notify(enquiry.reference, input, items, site).catch((error) => {
    logger.error("enquiry_notification_failed", {
      reference: enquiry.reference,
      message: error instanceof Error ? error.message : String(error),
    });
  });

  return { ok: true, reference: enquiry.reference };
}

async function notify(
  reference: string,
  input: EnquiryInput,
  items: Array<{ productName: string; sku: string; quantity: number }>,
  site?: string,
) {
  const lines = items
    .map((item) => `  • ${item.productName} (${item.sku}) — quantity ${item.quantity}`)
    .join("\n");

  await notifyInternal({
    replyTo: input.contactEmail,
    subject: `New enterprise enquiry ${reference} — ${input.companyName}`,
    text: [
      `Enquiry reference: ${reference}`,
      ...leadSourceRecord(input.attribution, site).lines,
      "",
      `Company:   ${input.companyName}`,
      `Contact:   ${input.contactName}`,
      `Email:     ${input.contactEmail}`,
      `Phone:     ${input.contactPhone}`,
      input.gstin ? `GSTIN:     ${input.gstin}` : null,
      `Location:  ${[input.city, input.country].filter(Boolean).join(", ")}`,
      input.userCount ? `Users:     ${input.userCount}` : null,
      `Timeline:  ${input.timeline.replace(/_/g, " ").toLowerCase()}`,
      "",
      "Products requested:",
      lines,
      "",
      input.requirements ? `Requirements:\n${input.requirements}` : null,
      ...(attributionLines(input.attribution).length > 0
        ? ["", ...attributionLines(input.attribution)]
        : []),
    ]
      .filter((line) => line !== null)
      .join("\n"),
  });

  /*
   * A button only where it leads somewhere.
   *
   * `/track-order` deliberately refuses reference-only lookup — status lives
   * inside the account, because a form that returned an enquiry for any
   * reference typed into it would hand one customer's enquiry to anyone who
   * guessed. So the link is offered only when this address already has an
   * account to sign in to; for everyone else the reference and a reply are the
   * honest answer, and a button leading to a sign-in wall is not.
   */
  const account = await prisma.user.findUnique({
    where: { email: input.contactEmail },
    select: { id: true },
  });

  await sendAcknowledgement({
    kind: "enquiry",
    to: input.contactEmail,
    name: input.contactName,
    reference,
    lines: items.map((item) => ({ name: item.productName, sku: item.sku, quantity: item.quantity })),
    details: [
      ["Organisation", input.companyName],
      ["Timeline", input.timeline.replace(/_/g, " ").toLowerCase()],
      ["Users", input.userCount ? String(input.userCount) : null],
      ["Location", [input.city, input.country].filter(Boolean).join(", ") || null],
    ],
    trackUrl: account ? absoluteUrl(`/account/enquiries/${reference}`) : null,
  });
}
