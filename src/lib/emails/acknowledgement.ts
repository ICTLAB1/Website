import "server-only";

import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { UAE_ORIGIN } from "@/lib/region";
import { sendMail } from "@/lib/mail";
import { currentCertifications } from "@/lib/queries/certifications";
import { getSiteConfig } from "@/lib/site-config";
import { logger } from "@/lib/logger";
import { REPLY_WITHIN_HOURS } from "@/lib/reply-time";
import { acknowledgementSubject, renderAcknowledgementHtml, renderAcknowledgementText, type AckInput, type AckKind } from "@/lib/emails/acknowledgement-template";

/**
 * Sends the automatic reply for an enquiry, a requirement or a message.
 *
 * The promise in it, a reply within one working day, comes from `lib/reply-time`, which the confirmation pages share.
 * Everything the email says about the company is read from the settings and the
 * records that already drive the public site, so it cannot drift from it: the
 * certifications are those not yet expired, the partner designations are those
 * confirmed recently enough to print, and anything not filled in is left out
 * rather than guessed.
 */

export const ACK_REPLY_WITHIN_HOURS = REPLY_WITHIN_HOURS;

export type AcknowledgementRequest = {
  kind: AckKind;
  to: string;
  name: string;
  reference: string;
  lines?: AckInput["lines"];
  details?: AckInput["details"];
  message?: string | null;
  trackUrl?: string | null;
};

const receivedOn = () =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
const receivedOnUae = () =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai" }).format(new Date());

export async function buildAcknowledgement(request: AcknowledgementRequest): Promise<{ subject: string; html: string; text: string }> {
  const [config, certifications, partners] = await Promise.all([getSiteConfig(), currentCertifications(), currentPartnerBadges()]);
  const url = config.url;
  const input: AckInput = {
    kind: request.kind,
    name: request.name,
    reference: request.reference,
    lines: request.lines,
    details: request.details,
    message: request.message,
    trackUrl: request.trackUrl,
    replyWithinHours: ACK_REPLY_WITHIN_HOURS,
    receivedOn: url === UAE_ORIGIN ? receivedOnUae() : receivedOn(),
    company: {
      name: config.tradingName,
      legalName: config.entityName,
      tagline: config.tagline,
      url,
      logoUrl: `${url}/email-logo-light.png`,
      address: config.formattedAddress,
    },
    // No phone number: the owner asked for it to be left out. Visitors reply to the email.
    contact: { email: config.email.sales ?? config.email.support, phone: null },
    // A designation alone ("Solutions Partner") means nothing without the brand it belongs to.
    credentials: [...certifications.map((c) => c.standard), ...partners.map((p) => (p.label.toLowerCase().includes(p.name.toLowerCase()) ? p.label : `${p.name} ${p.label}`))],
  };
  return { subject: acknowledgementSubject(request.kind, request.reference), html: renderAcknowledgementHtml(input), text: renderAcknowledgementText(input) };
}

export async function sendAcknowledgement(request: AcknowledgementRequest): Promise<void> {
  try {
    const email = await buildAcknowledgement(request);
    await sendMail({ to: request.to, subject: email.subject, text: email.text, html: email.html });
  } catch (error) {
    // The enquiry is already recorded; a failed acknowledgement must never lose it or fail the request.
    logger.error("acknowledgement_failed", { kind: request.kind, message: error instanceof Error ? error.message : String(error) });
  }
}
