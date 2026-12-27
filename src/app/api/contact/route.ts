import { attributionLines } from "@/lib/attribution";
import { crmSite } from "@/lib/region-server";
import { UAE_ENQUIRY_COUNTRIES } from "@/lib/region";
import { leadSourceRecord } from "@/lib/lead-source-record";
import { queueLeadForCrm } from "@/lib/crm/lead-events";
import { jsonError, jsonOk, withErrorHandling } from "@/lib/api";
import { requireJsonBody } from "@/lib/http/json-body";
import { verifyCsrf } from "@/lib/auth/csrf";
import { hit, LIMITS } from "@/lib/auth/rate-limit";
import { ipFromRequest } from "@/lib/auth/request";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { contactSchema, fieldErrorsOf } from "@/lib/validation";
import { publicReference } from "@/lib/auth/tokens";
import { notifyInternal } from "@/lib/mail";
import { sendAcknowledgement } from "@/lib/emails/acknowledgement";
import { recordAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";
import { humanise } from "@/lib/utils";

/**
 * Public contact form.
 *
 * Stored as a support ticket so nothing is lost when email delivery is not
 * configured, and notified by email when it is.
 */
export const POST = withErrorHandling("contact.create", async (request: Request) => {
  if (await verifyCsrf(request)) {
    return jsonError("forbidden", "Your session has expired. Please reload the page and try again.");
  }

  const ip = ipFromRequest(request);
  const limit = hit(`contact:${ip}`, LIMITS.contact.limit, LIMITS.contact.windowSeconds);
  if (!limit.allowed) {
    return jsonError("rate_limited", "You have sent several messages recently. Please try again later.", {
      headers: { "retry-after": String(limit.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await requireJsonBody(request);
  } catch {
    return jsonError("bad_request", "The request could not be read.");
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("validation_failed", "Please correct the highlighted fields.", {
      fieldErrors: fieldErrorsOf(parsed.error),
    });
  }

  // Honeypot — accepted silently so a bot cannot tell it was rejected.
  if (parsed.data.website) {
    logger.warn("contact_honeypot_triggered", {});
    return jsonOk({ reference: "TKT-0000-XXXXXX" });
  }

  const input = parsed.data;
  const user = await getSessionUser();
  const reference = publicReference("TKT");
  const campaign = attributionLines(input.attribution);
  if (campaign.length > 0) campaign.unshift("");
  const site = await crmSite();
  const leadSource = leadSourceRecord(input.attribution, site).lines;
  // On the UAE site the company and the country are asked for, and the country is kept with the message.
  const uaeCountry = String((body as { uaeCountry?: unknown } | null)?.uaeCountry ?? "").trim();
  if (site) {
    if (!input.companyName?.trim()) return jsonError("validation_failed", "Enter your company name.", { fieldErrors: { companyName: ["Enter your company name."] } });
    if (!(UAE_ENQUIRY_COUNTRIES as readonly string[]).includes(uaeCountry)) return jsonError("validation_failed", "Choose your country.", { fieldErrors: { uaeCountry: ["Choose your country."] } });
  }

  await prisma.supportTicket.create({
    data: {
      reference,
      userId: user?.id ?? null,
      subject: `${input.topic}: message from ${input.name}`,
      category: input.topic,
      message: [
        ...leadSource,
        `Name: ${input.name}`,
        `Email: ${input.email}`,
        input.phone ? `Phone: ${input.phone}` : null,
        input.companyName ? `Company: ${input.companyName}` : null,
        site ? `Country: ${uaeCountry}` : null,
        "",
        input.message,
        ...campaign,
      ]
        .filter((line) => line !== null)
        .join("\n"),
      priority: input.topic === "ENTERPRISE" ? "HIGH" : "NORMAL",
    },
  });

  // Sales-minded messages are leads; a support request is not.
  if (input.topic !== "SUPPORT") {
    const source = leadSourceRecord(input.attribution, site).columns;
    void queueLeadForCrm({
      reference,
      kind: "contact",
      company: input.companyName ?? null,
      contact: input.name,
      email: input.email,
      phone: input.phone ?? null,
      note: input.message,
      leadSourceLabel: source.leadSourceLabel,
      utmSource: source.utmSource,
      utmMedium: source.utmMedium,
      utmCampaign: source.utmCampaign,
      utmTerm: source.utmTerm,
      utmContent: source.utmContent,
      gclid: source.gclid,
      fbclid: source.fbclid,
      referrer: source.referrer,
      landingPage: source.landingPage,
    });
  }

  void notifyInternal({
    replyTo: input.email,
    subject: `Website enquiry ${reference} — ${input.topic}`,
    text: [
      `Reference: ${reference}`,
      ...leadSource,
      `Topic:     ${input.topic}`,
      `Name:      ${input.name}`,
      `Email:     ${input.email}`,
      input.phone ? `Phone:     ${input.phone}` : null,
      input.companyName ? `Company:   ${input.companyName}` : null,
      "",
      input.message,
      ...campaign,
    ]
      .filter((line) => line !== null)
      .join("\n"),
  });

  void sendAcknowledgement({
    kind: "message",
    to: input.email,
    name: input.name,
    reference,
    message: input.message,
    details: [
      ["Topic", humanise(input.topic)],
      ["Organisation", input.companyName ?? null],
    ],
  });

  await recordAudit({
    action: "contact.message_received",
    entityType: "SupportTicket",
    entityId: reference,
    metadata: { topic: input.topic },
    ip,
    actorId: user?.id ?? null,
  });

  return jsonOk({ reference });
});
