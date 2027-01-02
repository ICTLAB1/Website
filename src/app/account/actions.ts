"use server";

import { revalidatePath } from "next/cache";
import { notifyQuoteDecision, notifyQuoteMessage, notifyTicketRaised } from "@/lib/emails/transactional";
import { prisma } from "@/lib/db";
import { canTransact, requireUser } from "@/lib/auth/guards";
import { canInCompany } from "@/lib/auth/capabilities";
import { addQuoteMessage } from "@/lib/quote-revision";
import { companySchema, fieldErrorsOf, profileSchema, supportTicketSchema } from "@/lib/validation";
import { publicReference } from "@/lib/auth/tokens";
import { recordAudit } from "@/lib/audit";
import { clientIp } from "@/lib/auth/request";
import { hit, LIMITS } from "@/lib/auth/rate-limit";
import { decideOnQuote } from "@/lib/quote-service";
import { lookupGstin, registrationIsActive } from "@/lib/gstin-lookup";
import { gstStateName, isValidGstin, normaliseGstin, panFromGstin } from "@/lib/gstin";
import { createOrderFromQuote } from "@/lib/order-service";
import { z } from "zod";
import { queueTicketForCrm } from "@/lib/crm/ticket-events";

/**
 * Account mutations.
 *
 * Server Actions carry Next.js's built-in Origin/Host verification, so they do
 * not need the separate double-submit token used by the JSON API routes. Each
 * action re-resolves the session itself rather than trusting anything the form
 * submitted - notably, neither the user id nor the company id is ever read
 * from the request body.
 */

export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function updateProfile(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/account/profile");

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    // Only these two columns are writable here. Role, email and password hash
    // are deliberately not updatable through this action.
    data: { name: parsed.data.name, phone: parsed.data.phone || null },
  });

  await recordAudit({
    actorId: user.id,
    action: "account.profile_updated",
    entityType: "User",
    entityId: user.id,
    ip: await clientIp(),
  });

  revalidatePath("/account/profile");
  revalidatePath("/account");
  return { status: "success", message: "Your profile has been updated." };
}

export async function updateCompany(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/account/company");

  /*
   * The company profile is what goes on every tax invoice we raise for this
   * organisation, so it is not something any colleague may edit. A viewer or a
   * finance user reading the page sees the details; only a company
   * administrator may change them.
   */
  if (!canInCompany(user, "company.manage")) {
    return {
      status: "error",
      message:
        "Only a company administrator can change these details. Ask whoever manages your organisation's account.",
    };
  }

  const parsed = companySchema.safeParse({
    name: formData.get("name"),
    gstin: String(formData.get("gstin") ?? "").toUpperCase(),
    pan: String(formData.get("pan") ?? "").toUpperCase(),
    phone: formData.get("phone"),
    website: formData.get("website"),
    addressLine1: formData.get("addressLine1"),
    addressLine2: formData.get("addressLine2"),
    city: formData.get("city"),
    state: formData.get("state"),
    postcode: formData.get("postcode"),
    country: formData.get("country") || "India",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const data = {
    name: parsed.data.name,
    gstin: parsed.data.gstin || null,
    pan: parsed.data.pan || null,
    phone: parsed.data.phone || null,
    website: parsed.data.website || null,
    addressLine1: parsed.data.addressLine1 || null,
    addressLine2: parsed.data.addressLine2 || null,
    city: parsed.data.city || null,
    state: parsed.data.state || null,
    postcode: parsed.data.postcode || null,
    country: parsed.data.country || "India",
  };

  if (user.companyId) {
    // Scoped by the company id resolved from the session, never from the form.
    await prisma.company.update({ where: { id: user.companyId }, data });
  } else {
    /*
     * Whoever creates the organisation administers it. There is nobody else to
     * do it, and an organisation whose only member cannot invite anybody or
     * edit its own details is a dead end.
     */
    const company = await prisma.company.create({ data, select: { id: true } });
    await prisma.user.update({
      where: { id: user.id },
      data: { companyId: company.id, companyRole: "ADMIN" },
    });

    // No session to reissue: the session record is resolved against the user
    // row on every request, so the new company and role are in effect on the
    // next one. Signing somebody out for saving their own company details
    // would be a strange way to thank them.
  }

  await recordAudit({
    actorId: user.id,
    action: "account.company_updated",
    entityType: "Company",
    entityId: user.companyId,
    ip: await clientIp(),
  });

  revalidatePath("/account/company");
  return { status: "success", message: "Your company details have been updated." };
}

/**
 * Fills the company profile in from the GST registration behind a GSTIN.
 *
 * The thing a person actually wants when they are typing their own company's
 * details into a form for the fourth time this month: give the number, get the
 * name and the address that the tax authority already holds.
 *
 * ## What it will and will not overwrite
 *
 * Empty fields are filled; filled ones are left alone unless the person ticks
 * the box that says otherwise. A registered address is the *registered* one,
 * which is often a chartered accountant's office rather than where the
 * organisation actually sits, and quietly replacing a delivery address somebody
 * typed with the address on a certificate is how a consignment goes to the
 * wrong building. So the default is additive and replacing is a deliberate act.
 *
 * ## What it says when it cannot
 *
 * Every failure names what happened and what to do about it. "Not connected"
 * is not the same as "no such GSTIN", and neither is the same as "the provider
 * is down" — the person reading this has to know whether to check their number,
 * wait, or tell somebody. The PAN and the state are still filled in either
 * way: both are arithmetic on the number they typed, and neither needs anybody
 * to be reachable.
 */
export async function fillCompanyFromGstin(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/account/company");

  if (!canInCompany(user, "company.manage")) {
    return {
      status: "error",
      message:
        "Only a company administrator can change these details. Ask whoever manages your organisation's account.",
    };
  }

  const limit = hit(`gstinfill:${user.id}`, 15, 600);
  if (!limit.allowed) {
    return { status: "error", message: "Too many lookups just now. Please wait a moment." };
  }

  const entered = normaliseGstin(String(formData.get("gstin") ?? "").toUpperCase());
  if (!entered || !isValidGstin(entered)) {
    return {
      status: "error",
      message: "That is not a valid GSTIN. Check the fifteen characters and try again.",
      fieldErrors: { gstin: ["Fails its own check digit."] },
    };
  }

  const replace = formData.get("replaceExisting") === "on";
  const existing = user.companyId
    ? await prisma.company.findUnique({
        where: { id: user.companyId },
        select: {
          name: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          postcode: true,
        },
      })
    : null;

  const result = await lookupGstin(entered);

  /*
   * The offline half happens regardless.
   *
   * The state is the first two digits of the number and the PAN is the middle
   * ten; neither needs a provider, and both are worth writing even when the
   * lookup could not be made — the state in particular decides whether a
   * quotation carries IGST or CGST and SGST.
   */
  const offline: Record<string, string> = { gstin: entered };
  const pan = panFromGstin(entered);
  if (pan) offline.pan = pan;
  const stateFromNumber = gstStateName(entered);
  if (stateFromNumber && (replace || !existing?.state)) offline.state = stateFromNumber;

  if (!result.ok) {
    if (user.companyId) {
      await prisma.company.update({ where: { id: user.companyId }, data: offline });
      revalidatePath("/account/company");
    }

    const message =
      result.reason === "not_configured"
        ? "We cannot look GST registrations up on this site yet, so please fill the rest in yourself. Your GSTIN, PAN and state have been saved."
        : result.reason === "not_found"
          ? "The GST system has no record of that number. Please check it — the rest of the form is yours to fill in."
          : result.reason === "malformed"
            ? "That is not a valid GSTIN."
            : "The GST system could not be reached just now. Your GSTIN, PAN and state have been saved; please fill the rest in, or try again later.";

    return { status: "error", message };
  }

  const { details } = result;

  const filled: Record<string, string> = { ...offline };
  const take = (field: string, value: string | null, current: string | null | undefined) => {
    if (!value) return;
    if (!replace && current) return;
    filled[field] = value;
  };

  take("name", details.legalName, existing?.name);
  take("addressLine1", details.address?.line1 ?? null, existing?.addressLine1);
  take("addressLine2", details.address?.line2 ?? null, existing?.addressLine2);
  take("city", details.address?.city ?? null, existing?.city);
  take("state", details.address?.state ?? details.stateName ?? null, existing?.state);
  take("postcode", details.address?.postcode ?? null, existing?.postcode);

  if (user.companyId) {
    await prisma.company.update({ where: { id: user.companyId }, data: filled });
  } else {
    const company = await prisma.company.create({
      data: { name: filled.name ?? details.legalName ?? "", ...filled, country: "India" },
      select: { id: true },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: { companyId: company.id, companyRole: "ADMIN" },
    });
  }

  await recordAudit({
    actorId: user.id,
    action: "account.company_filled_from_gstin",
    entityType: "Company",
    entityId: user.companyId,
    metadata: { source: details.source, status: details.status },
    ip: await clientIp(),
  });

  revalidatePath("/account/company");

  /*
   * A cancelled registration is said out loud.
   *
   * Filling the form in and staying quiet about the status would be the worst
   * outcome: everything looks right, and the first anybody hears of it is a
   * rejected input-tax-credit claim months later.
   */
  if (!registrationIsActive(details.status)) {
    return {
      status: "error",
      message: `We filled in what we could, but the GST system reports this registration as ${details.status ?? "not active"}. Please check it before ordering.`,
    };
  }

  return {
    status: "success",
    message:
      details.source === "search"
        ? "Filled in from your GST registration. Please check it over before saving."
        : "Your GSTIN is registered and active. This site can confirm a registration but not read its address, so please fill the rest in.",
  };
}

export async function createSupportTicket(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/account/support");

  if (!canInCompany(user, "service.act")) {
    return {
      status: "error",
      message: "Your access is read-only. Ask a colleague with support access to raise this.",
    };
  }

  const ip = await clientIp();
  const limit = hit(`ticket:${user.id}`, LIMITS.contact.limit, LIMITS.contact.windowSeconds);
  if (!limit.allowed) {
    return {
      status: "error",
      message: "You have raised several tickets recently. Please contact us directly if this is urgent.",
    };
  }

  const parsed = supportTicketSchema.safeParse({
    subject: formData.get("subject"),
    category: formData.get("category"),
    message: formData.get("message"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      reference: publicReference("TKT"),
      userId: user.id,
      // So a colleague can pick the ticket up when the person who raised it is
      // not around to answer.
      companyId: user.companyId,
      subject: parsed.data.subject,
      category: parsed.data.category,
      message: parsed.data.message,
    },
    select: { reference: true },
  });

  /*
   * Both sides told, after the ticket exists.
   *
   * The contact form has always done this; the same form inside the account did
   * not, so a signed-in customer — the one most likely to be mid-purchase —
   * raised a ticket and heard nothing, and nobody here was alerted either.
   */
  await notifyTicketRaised({
    reference: ticket.reference,
    subject: parsed.data.subject,
    category: parsed.data.category,
    message: parsed.data.message,
    customerName: user.name,
    customerEmail: user.email,
  });

  /* And the CRM, which is where the team actually works the ticket. Until
     this call existed, a ticket raised here reached this site's mailbox
     and nothing else: no queue, no SLA clock, nobody's name against it. */
  await queueTicketForCrm(ticket.reference);

  await recordAudit({
    actorId: user.id,
    action: "support.ticket_created",
    entityType: "SupportTicket",
    entityId: ticket.reference,
    ip,
  });

  revalidatePath("/account/support");
  return {
    status: "success",
    message: `Ticket ${ticket.reference} has been raised. We will respond to the email address on your account.`,
  };
}

// ---------------------------------------------------------------------------
// Quotation decisions
// ---------------------------------------------------------------------------

const quoteDecisionSchema = z.object({
  reference: z.string().trim().regex(/^QTE-\d{4}-[A-Z0-9]{6}$/, "Invalid reference."),
  decision: z.enum(["ACCEPTED", "DECLINED"]),
  poNumber: z.string().trim().max(64).optional(),
});

/**
 * Records the customer's decision on a quotation and, on acceptance, raises the
 * order.
 *
 * Both steps re-resolve the session and scope by user id, so a reference
 * belonging to another organisation matches nothing. Status, expiry and
 * duplicate-order checks all happen server-side in the services, never on the
 * strength of which button the browser rendered.
 */
/** Reads the decision straight off the form, before validation, for the guard. */
function parsedDecisionIsAccept(formData: FormData): boolean {
  return String(formData.get("decision") ?? "").toUpperCase() === "ACCEPTED";
}

export async function decideQuote(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/account/quotes");

  /*
   * Accepting a quotation raises an order in this account's name and puts
   * licences on their way to this address. Both are worth confirming the
   * address first.
   *
   * Rejecting is not gated — refusing a quotation costs nothing and commits
   * nobody, and there is no reason to trap somebody in a quotation they do not
   * want because their email has not arrived.
   */
  /*
   * Responding to a quotation commits the organisation, so it is gated on the
   * role inside it rather than on merely holding an account there. A viewer may
   * read the quotation and may not accept it.
   */
  if (!canInCompany(user, "quotes.act")) {
    return {
      status: "error",
      message:
        "Your access does not include responding to quotations. Ask a colleague with procurement access.",
    };
  }

  if (parsedDecisionIsAccept(formData) && !(await canTransact(user))) {
    return {
      status: "error",
      message:
        "Please confirm your email address before accepting a quotation. We have sent you a link; you can request another from your account.",
    };
  }

  const parsed = quoteDecisionSchema.safeParse({
    reference: formData.get("reference"),
    decision: formData.get("decision"),
    poNumber: formData.get("poNumber"),
  });
  if (!parsed.success) {
    return { status: "error", message: "That response could not be recorded." };
  }

  const decision = await decideOnQuote(parsed.data.reference, user, parsed.data.decision);
  if (!decision.ok) return { status: "error", message: decision.reason };

  const ip = await clientIp();

  await recordAudit({
    actorId: user.id,
    action: `quote.${parsed.data.decision.toLowerCase()}`,
    entityType: "Quote",
    entityId: parsed.data.reference,
    ip,
  });

  if (parsed.data.decision === "DECLINED") {
    await notifyQuoteDecision({
      reference: parsed.data.reference,
      decision: "DECLINED",
      totalMinor: decision.totalMinor,
      currency: decision.currency,
      customerName: user.name,
      customerEmail: user.email,
      orderReference: null,
    });

    revalidatePath("/account/quotes");
    revalidatePath(`/account/quotes/${parsed.data.reference}`);
    return {
      status: "success",
      message: "Thank you — we have recorded that you are not proceeding.",
    };
  }

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      name: true,
      email: true,
      phone: true,
      company: {
        select: {
          name: true,
          gstin: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          postcode: true,
          country: true,
        },
      },
    },
  });

  const address = profile?.company
    ? [
        profile.company.addressLine1,
        profile.company.addressLine2,
        [profile.company.city, profile.company.state, profile.company.postcode]
          .filter(Boolean)
          .join(" "),
        profile.company.country,
      ]
        .filter(Boolean)
        .join(", ")
    : null;

  const order = await createOrderFromQuote(parsed.data.reference, user, {
    // Billing identity comes from the account, never from the submitted form.
    name: profile?.company?.name ?? profile?.name ?? user.name,
    email: profile?.email ?? user.email,
    phone: profile?.phone ?? null,
    gstin: profile?.company?.gstin ?? null,
    address,
    poNumber: parsed.data.poNumber || null,
  });

  if (!order.ok) return { status: "error", message: order.reason };

  await recordAudit({
    actorId: user.id,
    action: "order.created",
    entityType: "Order",
    entityId: order.reference,
    metadata: { quote: parsed.data.reference },
    ip,
  });

  /*
   * Sales find out that a quotation was accepted.
   *
   * Until now nobody did. An accepted quotation raised an order and sat in the
   * panel until somebody happened to look — which, for the single most
   * commercially significant thing a customer can do on this site, is not good
   * enough. The customer already has their order confirmation from
   * `createOrderFromQuote`; this is the other half.
   */
  await notifyQuoteDecision({
    reference: parsed.data.reference,
    decision: "ACCEPTED",
    totalMinor: decision.totalMinor,
    currency: decision.currency,
    customerName: user.name,
    customerEmail: user.email,
    orderReference: order.reference,
  });

  revalidatePath("/account/quotes");
  revalidatePath("/account/orders");
  revalidatePath(`/account/quotes/${parsed.data.reference}`);

  return {
    status: "success",
    message: `Quotation accepted. Your order reference is ${order.reference} — we will confirm provisioning shortly.`,
  };
}

// ---------------------------------------------------------------------------
// Talking about a quotation
// ---------------------------------------------------------------------------

const quoteMessageSchema = z.object({
  reference: z.string().trim().regex(/^QTE-\d{4}-[A-Z0-9]{6}(-\d+)?$/, "Invalid reference."),
  body: z.string().trim().min(2, "Write your message first.").max(4000),
});

/**
 * A question, or a request for the quotation to be changed.
 *
 * Both go into the same thread beside the quotation rather than into an inbox,
 * so the conversation about a document lives with the document. Neither
 * changes the quotation: somebody here reads it and decides, because a
 * customer's message silently invalidating a document their finance team is
 * holding would be worse for everybody.
 */
async function writeOnQuote(
  formData: FormData,
  kind: "QUESTION" | "REVISION_REQUEST",
): Promise<ActionState> {
  const user = await requireUser("/account/quotes");

  if (!canInCompany(user, "quotes.act")) {
    return {
      status: "error",
      message:
        "Your access does not include responding to quotations. Ask a colleague with procurement access.",
    };
  }

  const parsed = quoteMessageSchema.safeParse({
    reference: formData.get("reference"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const limit = hit(`quote-message:${user.id}`, LIMITS.contact.limit, LIMITS.contact.windowSeconds);
  if (!limit.allowed) {
    return { status: "error", message: "Too many messages in a short period. Please try again shortly." };
  }

  const result = await addQuoteMessage(parsed.data.reference, user, {
    kind,
    body: parsed.data.body,
  });
  if (!result.ok) return { status: "error", message: result.reason };

  await recordAudit({
    actorId: user.id,
    action: kind === "QUESTION" ? "quote.question_asked" : "quote.revision_requested",
    entityType: "Quote",
    entityId: parsed.data.reference,
    ip: await clientIp(),
  });

  await notifyQuoteMessage({
    reference: parsed.data.reference,
    kind,
    body: parsed.data.body,
    customerName: user.name,
    customerEmail: user.email,
  });

  revalidatePath(`/account/quotes/${parsed.data.reference}`);
  return {
    status: "success",
    message:
      kind === "QUESTION"
        ? "Thank you — your question is with us and we will answer it here."
        : "Thank you — we will look at this and come back with a revised quotation.",
  };
}

export async function askAboutQuote(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await writeOnQuote(formData, "QUESTION");
}

export async function requestQuoteRevision(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await writeOnQuote(formData, "REVISION_REQUEST");
}
