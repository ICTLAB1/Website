import "server-only";

import { appUrl } from "@/lib/env";
import { notifyInternal, sendMail } from "@/lib/mail";
import { formatMoney } from "@/lib/money";
import { getSiteConfig } from "@/lib/site-config";
import { renderEmailHtml, renderEmailText, type EmailContent } from "@/lib/emails/shell";

/**
 * Messages about the reseller portal.
 *
 * Fire-and-forget, like every other notice here: the application, the order or
 * the decision has already been written down, and a mail server's bad minute is
 * not a reason to unwind it.
 */

async function toReseller(to: string, subject: string, content: EmailContent) {
  const config = await getSiteConfig();
  void sendMail({ to, subject, text: renderEmailText(content, config), html: renderEmailHtml(content, config), purpose: "transactional" });
}

async function toTeam(subject: string, content: EmailContent, replyTo?: string) {
  const config = await getSiteConfig();
  void notifyInternal({ subject, text: renderEmailText(content, config), html: renderEmailHtml(content, config), replyTo });
}

export async function notifyResellerApplied(input: { company: string; contactName: string; contactEmail: string; risk?: string; termsVersion?: string | null }) {
  await toTeam(
    `Reseller application: ${input.company}`,
    {
      heading: `New reseller application: ${input.company}`,
      paragraphs: ["A company has applied to resell through the partner portal. Review its details and decide in the admin panel."],
      details: [
        ["Company", input.company],
        ["Contact", `${input.contactName} <${input.contactEmail}>`],
        ...(input.risk ? ([["Risk rating", input.risk]] as Array<[string, string]>) : []),
      ],
      action: { label: "Review the application", url: `${appUrl()}/admin/resellers` },
    },
    input.contactEmail,
  );
  await toReseller(input.contactEmail, "We have received your reseller application", {
    heading: "Your application is with us",
    greetingName: input.contactName,
    paragraphs: ["Thank you for applying to resell through TechZoid. Our team will review it and reply to this address."],
    details: [["Company", input.company], ...(input.termsVersion ? ([["Terms accepted", `Reseller terms, version ${input.termsVersion}`]] as Array<[string, string]>) : [])],
    action: input.termsVersion ? { label: "Read the terms you accepted", url: `${appUrl()}/partner/terms/${encodeURIComponent(input.termsVersion)}` } : undefined,
  });
}

export async function notifyResellerDecision(input: {
  to: string;
  contactName: string;
  company: string;
  decision: "APPROVED" | "REJECTED" | "SUSPENDED" | "REINSTATED";
  note?: string | null;
}) {
  const copy = {
    APPROVED: { heading: "You are approved to resell", body: "Your company is approved. You can now sign in to the partner portal, add your customers and place orders." },
    REINSTATED: { heading: "Your reseller account is active again", body: "Your account has been reinstated. You can place orders again." },
    SUSPENDED: { heading: "Your reseller account is suspended", body: "You can still sign in and view your records, but you cannot place orders until it is reinstated." },
    REJECTED: { heading: "About your reseller application", body: "We are not able to approve your application at this time." },
  }[input.decision];
  await toReseller(input.to, copy.heading, {
    heading: copy.heading,
    greetingName: input.contactName,
    paragraphs: [copy.body, ...(input.note ? [input.note] : [])],
    details: [["Company", input.company]],
    ...(input.decision === "APPROVED" || input.decision === "REINSTATED" ? { action: { label: "Open the partner portal", url: `${appUrl()}/partner` } } : {}),
  });
}

export async function notifyResellerOrderPlaced(input: {
  reference: string;
  company: string;
  customer: string;
  totalMinor: number;
  currency: string;
  contactEmail: string;
  contactName: string;
}) {
  await toTeam(`Reseller order ${input.reference}: ${input.company}`, {
    heading: `New reseller order ${input.reference}`,
    paragraphs: ["A reseller has placed an order. Submit it in Partner Center and update its status."],
    details: [
      ["Reseller", input.company],
      ["Customer", input.customer],
      [input.currency === "INR" ? "Total including GST" : "Total", formatMoney(input.totalMinor, input.currency)],
    ],
    action: { label: "Open the order", url: `${appUrl()}/admin/reseller-orders/${input.reference}` },
  });
  await toReseller(input.contactEmail, `Order ${input.reference} received`, {
    heading: "We have your order",
    greetingName: input.contactName,
    paragraphs: ["Your order has been received and our team will submit it to Microsoft. You can follow its progress in the partner portal."],
    details: [
      ["Order", input.reference],
      ["Customer", input.customer],
      [input.currency === "INR" ? "Total including GST" : "Total", formatMoney(input.totalMinor, input.currency)],
    ],
    action: { label: "Track this order", url: `${appUrl()}/partner/orders/${input.reference}` },
  });
}

export async function notifyResellerOrderStatus(input: {
  reference: string;
  statusLabel: string;
  contactEmail: string;
  contactName: string;
  message?: string | null;
}) {
  await toReseller(input.contactEmail, `Order ${input.reference}: ${input.statusLabel}`, {
    heading: `Order ${input.reference} is now: ${input.statusLabel}`,
    greetingName: input.contactName,
    paragraphs: [input.message || "Open the order in the partner portal for the details."],
    details: [["Order", input.reference]],
    action: { label: "Open the order", url: `${appUrl()}/partner/orders/${input.reference}` },
  });
}

/** One update on one order, to everyone who should know: the reseller's contact and whoever placed it. */
export async function notifyResellerOrderUpdate(input: {
  reference: string;
  headline: string;
  message?: string | null;
  details?: Array<[string, string]>;
  recipients: Array<{ email: string; name: string }>;
}) {
  const seen = new Set<string>();
  for (const person of input.recipients) {
    const key = person.email.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    await toReseller(person.email, `Order ${input.reference}: ${input.headline}`, {
      heading: input.headline,
      greetingName: person.name,
      paragraphs: [input.message || "Open the order in the partner portal for the details."],
      details: [["Order", input.reference], ...(input.details ?? [])],
      action: { label: "Open the order", url: `${appUrl()}/partner/orders/${input.reference}` },
    });
  }
}

export async function notifyResellerInfoRequested(input: { to: string; contactName: string; company: string; message: string }) {
  await toReseller(input.to, "We need a little more for your reseller application", {
    heading: "More information needed",
    greetingName: input.contactName,
    paragraphs: ["Thank you for applying. Before we can decide, please add or correct the following, then submit again.", input.message],
    details: [["Company", input.company]],
    action: { label: "Update your application", url: `${appUrl()}/partner/onboarding` },
  });
}

export async function notifyResellerInvite(input: { to: string; companyName?: string | null; note?: string | null; url: string; days: number }) {
  await toReseller(input.to, "You are invited to resell Microsoft through TechZoid", {
    heading: "You are invited to become a TechZoid reseller",
    paragraphs: [
      `${input.companyName ? `${input.companyName} has` : "You have"} been invited to resell Microsoft cloud subscriptions through TechZoid. Create an account or sign in, then complete a short application. Your invitation is valid for ${input.days} days.`,
      ...(input.note ? [input.note] : []),
    ],
    action: { label: "Start your application", url: input.url },
  });
}

export async function notifyResellerPayment(input: { to: string; contactName: string; currency: string; amountMinor: number; reference?: string | null; kind: "PAYMENT" | "ADJUSTMENT"; note: string }) {
  await toReseller(input.to, input.kind === "PAYMENT" ? "Payment received" : "Your account statement was adjusted", {
    heading: input.kind === "PAYMENT" ? "We have recorded your payment" : "An adjustment was made to your statement",
    greetingName: input.contactName,
    paragraphs: [input.note],
    details: [["Amount", formatMoney(Math.abs(input.amountMinor), input.currency)], ...(input.reference ? ([["Reference", input.reference]] as Array<[string, string]>) : [])],
    action: { label: "View your statement", url: `${appUrl()}/partner/statement` },
  });
}

/** A reseller's message or request that staff need to see. */
export async function notifyTeamOfResellerNote(input: { subject: string; heading: string; paragraphs: string[]; url: string; details?: Array<[string, string]> }) {
  await toTeam(input.subject, { heading: input.heading, paragraphs: input.paragraphs, details: input.details, action: { label: "Open it", url: input.url } });
}
