"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { guard, isFailure } from "@/lib/admin/guard";
import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import { notifyResellerDecision, notifyResellerInfoRequested, notifyResellerInvite, notifyResellerPayment } from "@/lib/emails/reseller";
import { storeDocument, MAX_DOCUMENT_BYTES } from "@/lib/documents";
import { emailOrderUpdate } from "@/lib/reseller/notify";
import { createInvite, INVITE_DAYS, logEvent } from "@/lib/reseller/onboarding";
import { complianceFor, setCheck } from "@/lib/reseller/compliance-service";
import { publish as publishTerms } from "@/lib/reseller/terms";
import { parseImport } from "@/lib/reseller/csv";
import { decideApplication, moveOrder, recordLedgerEntry, resolveChange, updateChannel } from "@/lib/reseller/service";
import { decisionSchema, inviteSchema, invoiceSchema, ledgerSchema, messageSchema, tierSchema } from "@/lib/reseller/validation";

/**
 * Reseller administration. Reading is `resellers.read`; day-to-day order work is
 * `resellers.write`; the decisions that commit the business — approving,
 * pricing tier, credit limit, ledger entries — are `resellers.approve`.
 */

const fail = (message: string, fieldErrors?: Record<string, string[]>): AdminActionState => ({ status: "error", message, fieldErrors });

function flatten(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(error.flatten().fieldErrors)) if (value?.length) out[key] = value;
  return out;
}

export async function decideReseller(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;

  const parsed = decisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));
  const accountId = String(formData.get("accountId") ?? "");

  // Approving is gated on compliance: every checklist item done, documents checked, the email verified, and a director for a high-risk applicant.
  if (parsed.data.decision === "APPROVE") {
    const current = await prisma.resellerAccount.findUnique({ where: { id: accountId }, select: { status: true } });
    if (current && current.status !== "APPROVED") {
      const compliance = await complianceFor(accountId);
      if (!compliance) return fail("That reseller no longer exists.");
      if (compliance.blockers.length > 0) return fail(`Cannot approve yet. ${compliance.blockers.join(" ")}`);
      if (compliance.risk.level === "HIGH" && !["ADMIN", "DIRECTOR"].includes(staff.role ?? "")) return fail("This applicant is rated high risk, so only a director or an administrator can approve it.");
    }
  }

  const result = await decideApplication({
    accountId,
    decision: parsed.data.decision,
    tierId: parsed.data.tierId || null,
    billingCurrency: parsed.data.billingCurrency,
    creditLimitMinor: parsed.data.creditLimitRupees !== undefined ? Math.round(parsed.data.creditLimitRupees * 100) : undefined,
    decisionNote: parsed.data.decisionNote || null,
    kycNotes: parsed.data.kycNotes ?? undefined,
    decidedByUserId: staff.id,
  });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: staff.id, action: `reseller.${parsed.data.decision.toLowerCase()}`, entityType: "ResellerAccount", entityId: accountId, metadata: { status: result.status } });
  await logEvent(accountId, parsed.data.decision.toLowerCase(), { APPROVE: "Approved.", REJECT: "Rejected.", SUSPEND: "Suspended.", REINSTATE: "Reinstated.", REQUEST_INFO: "More information requested." }[parsed.data.decision], { kind: "staff", userId: staff.id });
  if (parsed.data.decision === "APPROVE") {
    // Checks are repeated yearly. Set once, on the first approval.
    await prisma.resellerAccount.updateMany({ where: { id: accountId, kycReviewDueAt: null }, data: { kycReviewDueAt: new Date(Date.now() + 365 * 86_400_000) } });
  }
  const account = await prisma.resellerAccount.findUnique({ where: { id: accountId }, select: { contactEmail: true, contactName: true, company: { select: { name: true } } } });
  if (account) {
    if (parsed.data.decision === "REQUEST_INFO") {
      await notifyResellerInfoRequested({ to: account.contactEmail, contactName: account.contactName, company: account.company.name, message: parsed.data.decisionNote ?? "" });
    } else {
      const label = { APPROVE: "APPROVED", REJECT: "REJECTED", SUSPEND: "SUSPENDED", REINSTATE: "REINSTATED" } as const;
      await notifyResellerDecision({ to: account.contactEmail, contactName: account.contactName, company: account.company.name, decision: label[parsed.data.decision], note: parsed.data.decisionNote || null });
    }
  }
  revalidatePath("/admin/resellers");
  revalidatePath(`/admin/resellers/${accountId}`);
  return { status: "success", message: "Saved." };
}

export async function addLedgerEntry(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;

  const parsed = ledgerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));
  const resellerId = String(formData.get("accountId") ?? "");
  const exists = await prisma.resellerAccount.findUnique({ where: { id: resellerId }, select: { id: true } });
  if (!exists) return fail("That reseller no longer exists.");

  const entry = await recordLedgerEntry({ resellerId, kind: parsed.data.kind, amountRupees: parsed.data.amountRupees, reference: parsed.data.reference, note: parsed.data.note, createdByUserId: staff.id });
  await recordAudit({ actorId: staff.id, action: "reseller.ledger", entityType: "ResellerLedgerEntry", entityId: entry.id, metadata: { kind: parsed.data.kind, amountMinor: entry.amountMinor } });
  const owner = await prisma.resellerAccount.findUnique({ where: { id: resellerId }, select: { contactEmail: true, contactName: true, billingCurrency: true } });
  if (owner) await notifyResellerPayment({ to: owner.contactEmail, contactName: owner.contactName, currency: owner.billingCurrency, amountMinor: entry.amountMinor, reference: parsed.data.reference, kind: parsed.data.kind, note: parsed.data.note });
  revalidatePath(`/admin/resellers/${resellerId}`);
  return { status: "success", message: "Ledger entry recorded and the reseller emailed." };
}

export async function saveResellerTier(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;

  const parsed = tierSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));
  const discountBps = Math.round(parsed.data.discountPercent * 100);
  const id = String(formData.get("id") ?? "");

  if (id) {
    await prisma.resellerTier.update({ where: { id }, data: { name: parsed.data.name, discountBps } });
  } else {
    const count = await prisma.resellerTier.count();
    await prisma.resellerTier.create({ data: { name: parsed.data.name, discountBps, displayOrder: count } });
  }
  await recordAudit({ actorId: staff.id, action: "reseller.tier.saved", entityType: "ResellerTier", entityId: id || null, metadata: { name: parsed.data.name, discountBps } });
  revalidatePath("/admin/resellers");
  return { status: "success", message: "Tier saved. It applies to orders placed from now on." };
}

export async function moveResellerOrder(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.write" });
  if (isFailure(staff)) return staff;

  const reference = String(formData.get("reference") ?? "");
  const to = String(formData.get("to") ?? "");
  if (!["SUBMITTED", "PROVISIONED", "NEEDS_ATTENTION", "CANCELLED"].includes(to)) return fail("Choose a status.");

  const lines: Array<{ lineId: string; subscriptionRef: string; renewsAt: Date | null }> = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("sub_") || typeof value !== "string") continue;
    const lineId = key.slice(4);
    const renews = String(formData.get(`renews_${lineId}`) ?? "");
    const date = renews ? new Date(`${renews}T00:00:00.000Z`) : null;
    lines.push({ lineId, subscriptionRef: value, renewsAt: date && !Number.isNaN(date.getTime()) ? date : null });
  }

  const result = await moveOrder({
    reference,
    to: to as "SUBMITTED" | "PROVISIONED" | "NEEDS_ATTENTION" | "CANCELLED",
    message: String(formData.get("message") ?? "") || null,
    internalNote: formData.has("internalNote") ? String(formData.get("internalNote") ?? "") : undefined,
    actorUserId: staff.id,
    lines,
  });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: staff.id, action: `reseller.order.${to.toLowerCase()}`, entityType: "ResellerOrder", entityId: reference });
  await emailOrderUpdate(reference, `Your order is now: ${result.statusLabel}`, String(formData.get("message") ?? "") || null);
  revalidatePath("/admin/reseller-orders");
  revalidatePath(`/admin/reseller-orders/${reference}`);
  return { status: "success", message: `Order is now ${result.statusLabel.toLowerCase()}.` };
}

export async function setOrderChannel(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.write" });
  if (isFailure(staff)) return staff;
  const reference = String(formData.get("reference") ?? "");
  const channel = String(formData.get("channel") ?? "");
  if (!["MANUAL", "PARTNER_CENTER", "INGRAM", "SAVEX"].includes(channel)) return fail("Choose where this order is bought.");
  const costs: Record<string, number | null> = {};
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("cost_") || typeof value !== "string") continue;
    if (value.trim() === "") { costs[key.slice(5)] = null; continue; }
    const rupees = Number(value);
    if (!Number.isFinite(rupees) || rupees < 0) return fail("Costs must be zero or more.");
    costs[key.slice(5)] = rupees;
  }
  const result = await updateChannel({ reference, channel: channel as "MANUAL" | "PARTNER_CENTER" | "INGRAM" | "SAVEX", channelOrderRef: String(formData.get("channelOrderRef") ?? "").trim() || null, costs, actorUserId: staff.id });
  if (!result.ok) return fail(result.error);
  await recordAudit({ actorId: staff.id, action: "reseller.order.channel", entityType: "ResellerOrder", entityId: reference, metadata: { channel } });
  // Channel, channel order number and cost are staff-only and never emailed.
  revalidatePath(`/admin/reseller-orders/${reference}`);
  return { status: "success", message: "Saved." };
}

export async function answerResellerChange(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.write" });
  if (isFailure(staff)) return staff;
  const outcome = String(formData.get("outcome") ?? "");
  const resolution = String(formData.get("resolution") ?? "").trim();
  if (outcome !== "DONE" && outcome !== "REJECTED") return fail("Choose an outcome.");
  if (resolution.length < 3) return fail("Say what was done, or why not: the reseller will read it.");
  const result = await resolveChange({ id: String(formData.get("id") ?? ""), outcome, resolution, actorUserId: staff.id });
  if (!result.ok) return fail(result.error);
  await recordAudit({ actorId: staff.id, action: `reseller.change.${outcome.toLowerCase()}`, entityType: "ResellerChangeRequest", entityId: String(formData.get("id") ?? "") });
  await emailOrderUpdate(result.orderReference, outcome === "DONE" ? "Your change request is complete" : "Your change request was declined", resolution);
  revalidatePath("/admin/reseller-orders/changes");
  return { status: "success", message: "Answered. The reseller has been emailed." };
}

/**
 * Applies a pasted sheet of results from a distributor's portal: distributor
 * order numbers, status moves and subscription IDs, one row per order or line.
 * Each order is applied on its own, and every row's outcome is reported, so one
 * bad row never blocks the rest and nothing is skipped silently.
 */
export async function importResellerSheet(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.write" });
  if (isFailure(staff)) return staff;
  const { rows, errors } = parseImport(String(formData.get("sheet") ?? ""));
  if (rows.length === 0) return fail(errors[0] ?? "Nothing to import.");

  const byOrder = new Map<string, typeof rows>();
  for (const row of rows) byOrder.set(row.reference, [...(byOrder.get(row.reference) ?? []), row]);

  const report: string[] = [...errors];
  let applied = 0;
  for (const [reference, group] of byOrder) {
    const order = await prisma.resellerOrder.findUnique({ where: { reference }, include: { lines: true } });
    if (!order) { report.push(`${reference}: no such order.`); continue; }
    const status = group.map((r) => r.status).find(Boolean) ?? null;
    const channelOrderRef = group.map((r) => r.channelOrderRef).find(Boolean) ?? undefined;
    const message = group.map((r) => r.message).find(Boolean) ?? null;
    if (!status) {
      if (channelOrderRef !== undefined) { await prisma.resellerOrder.update({ where: { id: order.id }, data: { channelOrderRef } }); applied += 1; }
      continue;
    }
    const lines = order.lines.map((line) => {
      const hit = group.find((r) => r.sku === line.sku) ?? (order.lines.length === 1 ? group[0] : undefined);
      const date = hit?.renewsAt ? new Date(`${hit.renewsAt}T00:00:00.000Z`) : null;
      return { lineId: line.id, subscriptionRef: hit?.subscriptionRef ?? line.subscriptionRef ?? "", renewsAt: date && !Number.isNaN(date.getTime()) ? date : line.renewsAt };
    });
    // A distributor result often arrives already provisioned; an order that was never marked submitted passes through that step first.
    if (status === "PROVISIONED" && order.status === "PLACED") {
      const step = await moveOrder({ reference, to: "SUBMITTED", message: "Submitted to the distributor.", actorUserId: staff.id, channelOrderRef });
      if (!step.ok) { report.push(`${reference}: ${step.error}`); continue; }
    }
    const result = await moveOrder({ reference, to: status, message, actorUserId: staff.id, lines, channelOrderRef });
    if (result.ok) {
      applied += 1;
      await recordAudit({ actorId: staff.id, action: `reseller.order.${status.toLowerCase()}`, entityType: "ResellerOrder", entityId: reference, metadata: { via: "sheet" } });
      await emailOrderUpdate(reference, `Your order is now: ${result.statusLabel}`, message);
    } else report.push(`${reference}: ${result.error}`);
  }
  revalidatePath("/admin/reseller-orders");
  return { status: report.length > 0 && applied === 0 ? "error" : "success", message: `${applied} order${applied === 1 ? "" : "s"} updated.${report.length ? ` Not applied: ${report.join(" ")}` : ""}` };
}


/** Hand-uploaded invoice. Nothing is generated: staff attach the PDF raised in their accounting software. */
export async function uploadResellerInvoice(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  const parsed = invoiceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));
  const file = formData.get("document");
  if (!(file instanceof File) || file.size === 0) return fail("Choose the invoice file.", { document: ["Choose a file."] });
  if (file.size > MAX_DOCUMENT_BYTES) return fail("That file is larger than 10 MB.", { document: ["Too large"] });
  const order = await prisma.resellerOrder.findUnique({ where: { reference: parsed.data.reference }, select: { id: true, resellerId: true, status: true, currency: true, reseller: { select: { companyId: true } } } });
  if (!order) return fail("That order was not found.");
  if (await prisma.resellerInvoice.findUnique({ where: { number: parsed.data.number }, select: { id: true } })) return fail("An invoice with that number is already on record.", { number: ["Already used."] });

  const stored = await storeDocument({ buffer: Buffer.from(await file.arrayBuffer()), filename: file.name, kind: "INVOICE", companyId: order.reseller.companyId, userId: staff.id, note: `Invoice ${parsed.data.number}` });
  if (!stored.ok) return fail(stored.reason === "unsupported" ? "We could not read that file. Send a PDF, an image or an Office document." : "That file could not be stored. Please try again.", { document: ["Not accepted"] });

  const invoice = await prisma.resellerInvoice.create({
    data: { number: parsed.data.number, orderId: order.id, resellerId: order.resellerId, invoiceDate: new Date(`${parsed.data.invoiceDate}T00:00:00.000Z`), amountMinor: Math.round(parsed.data.amountRupees * 100), note: parsed.data.note || null, documentRef: stored.document.reference, uploadedByUserId: staff.id },
    select: { id: true },
  });
  await recordAudit({ actorId: staff.id, action: "reseller.invoice.uploaded", entityType: "ResellerInvoice", entityId: invoice.id, metadata: { number: parsed.data.number } });
  await emailOrderUpdate(parsed.data.reference, `Invoice ${parsed.data.number} is available`, "Your invoice has been added to this order. Sign in to the partner portal to download it.", [["Invoice", parsed.data.number], ["Amount", formatMoney(Math.round(parsed.data.amountRupees * 100), order.currency)]]);
  revalidatePath(`/admin/reseller-orders/${parsed.data.reference}`);
  revalidatePath("/partner/invoices");
  return { status: "success", message: "Invoice uploaded. The reseller can see it now and has been emailed." };
}

export async function removeResellerInvoice(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  const invoice = await prisma.resellerInvoice.findUnique({ where: { id: String(formData.get("id") ?? "") }, include: { order: { select: { reference: true } } } });
  if (!invoice) return fail("That invoice no longer exists.");
  await prisma.$transaction([
    prisma.resellerInvoice.delete({ where: { id: invoice.id } }),
    prisma.document.updateMany({ where: { reference: invoice.documentRef }, data: { deletedAt: new Date() } }),
  ]);
  await recordAudit({ actorId: staff.id, action: "reseller.invoice.removed", entityType: "ResellerInvoice", entityId: invoice.id, metadata: { number: invoice.number } });
  await emailOrderUpdate(invoice.order.reference, `Invoice ${invoice.number} was withdrawn`, "This invoice was removed, usually so a corrected one can be uploaded. You will be emailed when it is replaced.");
  revalidatePath(`/admin/reseller-orders/${invoice.order.reference}`);
  revalidatePath("/partner/invoices");
  return { status: "success", message: "Invoice removed. The file is kept on record." };
}

export async function sendStaffOrderMessage(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.write" });
  if (isFailure(staff)) return staff;
  const parsed = messageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Write a message.");
  const order = await prisma.resellerOrder.findUnique({ where: { reference: parsed.data.reference }, select: { id: true } });
  if (!order) return fail("That order was not found.");
  await prisma.resellerOrderMessage.create({ data: { orderId: order.id, authorKind: "staff", authorUserId: staff.id, body: parsed.data.body } });
  await emailOrderUpdate(parsed.data.reference, "A message from TechZoid about your order", parsed.data.body);
  revalidatePath(`/admin/reseller-orders/${parsed.data.reference}`);
  return { status: "success", message: "Sent and emailed." };
}

/** Correct a subscription ID or renewal date after provisioning. The reseller is told, since it is on their order. */
export async function editSubscriptionDetails(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.write" });
  if (isFailure(staff)) return staff;
  const reference = String(formData.get("reference") ?? "");
  const order = await prisma.resellerOrder.findUnique({ where: { reference }, include: { lines: true } });
  if (!order || order.status !== "PROVISIONED") return fail("Only a provisioned order's subscription details can be edited.");
  const changed: string[] = [];
  for (const line of order.lines) {
    const sub = String(formData.get(`sub_${line.id}`) ?? "").trim();
    const renews = String(formData.get(`renews_${line.id}`) ?? "").trim();
    if (!sub) return fail("Every line needs a subscription ID.");
    const date = renews ? new Date(`${renews}T00:00:00.000Z`) : null;
    if (date && Number.isNaN(date.getTime())) return fail("Enter renewal dates as valid dates.");
    const same = sub === line.subscriptionRef && (date?.getTime() ?? null) === (line.renewsAt?.getTime() ?? null);
    if (same) continue;
    await prisma.resellerOrderLine.update({ where: { id: line.id }, data: { subscriptionRef: sub, renewsAt: date } });
    changed.push(`${line.variantName}: subscription ${sub}${date ? `, renews ${renews}` : ""}`);
  }
  if (changed.length === 0) return fail("Nothing changed.");
  await prisma.resellerOrderEvent.create({ data: { orderId: order.id, message: `Subscription details updated: ${changed.join("; ")}`, actorUserId: staff.id, actorKind: "staff" } });
  await recordAudit({ actorId: staff.id, action: "reseller.order.subscription_edited", entityType: "ResellerOrder", entityId: reference });
  await emailOrderUpdate(reference, "Subscription details updated", changed.join("\n"));
  revalidatePath(`/admin/reseller-orders/${reference}`);
  return { status: "success", message: "Updated and the reseller emailed." };
}

export async function inviteReseller(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));
  const invite = await createInvite({ email: parsed.data.email, companyName: parsed.data.companyName || null, tierId: parsed.data.tierId || null, creditLimitMinor: Math.round((parsed.data.creditLimitRupees ?? 0) * 100), billingCurrency: parsed.data.billingCurrency, note: parsed.data.note || null, createdByUserId: staff.id });
  await recordAudit({ actorId: staff.id, action: "reseller.invited", entityType: "ResellerInvite", entityId: invite.id });
  await notifyResellerInvite({ to: parsed.data.email, companyName: parsed.data.companyName || null, note: parsed.data.note || null, url: `${appUrl()}/partner/join/${invite.token}`, days: INVITE_DAYS });
  revalidatePath("/admin/resellers");
  return { status: "success", message: `Invitation emailed to ${parsed.data.email}. It is valid for ${INVITE_DAYS} days.` };
}

/** Mark an applicant's KYC document as checked (or not). */
export async function verifyKycDocument(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  const ref = String(formData.get("documentRef") ?? "");
  const row = await prisma.resellerKycDocument.findUnique({ where: { documentRef: ref }, select: { accountId: true } });
  if (!row) return fail("That document was not found.");
  const verified = String(formData.get("verified") ?? "") === "yes";
  await prisma.document.updateMany({ where: { reference: ref }, data: { verifiedAt: verified ? new Date() : null } });
  await recordAudit({ actorId: staff.id, action: verified ? "reseller.kyc.verified" : "reseller.kyc.unverified", entityType: "ResellerAccount", entityId: row.accountId, metadata: { documentRef: ref } });
  revalidatePath(`/admin/resellers/${row.accountId}`);
  return { status: "success", message: verified ? "Marked as checked." : "Marked as not checked." };
}


/** Record the outcome of one compliance check. */
export async function saveComplianceCheck(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  const status = String(formData.get("status") ?? "");
  if (!["PENDING", "PASSED", "FAILED", "NOT_APPLICABLE"].includes(status)) return fail("Choose an outcome.");
  const accountId = String(formData.get("accountId") ?? "");
  const result = await setCheck({ accountId, key: String(formData.get("key") ?? ""), status: status as "PASSED", note: String(formData.get("note") ?? ""), actorUserId: staff.id, actorRole: staff.role ?? "" });
  if (!result.ok) return fail(result.error);
  await recordAudit({ actorId: staff.id, action: "reseller.check", entityType: "ResellerAccount", entityId: accountId, metadata: { key: String(formData.get("key") ?? ""), status } });
  revalidatePath(`/admin/resellers/${accountId}`);
  return { status: "success", message: "Recorded." };
}

/* ───────────────────────── reseller terms ───────────────────────── */

const termsDraftSchema = z.object({ version: z.string().trim().min(3, "Give the version a short name.").max(40).regex(/^[A-Za-z0-9._-]+$/, "Letters, numbers, dots, dashes and underscores only.") });

/** Starts a new draft from the latest version, so a change is a new version and never an edit of one already accepted. */
export async function createTermsDraft(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  const parsed = termsDraftSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the version name.");
  if (await prisma.resellerTerms.findUnique({ where: { version: parsed.data.version }, select: { id: true } })) return fail("That version name is already used.");
  const latest = await prisma.resellerTerms.findFirst({ orderBy: { createdAt: "desc" } });
  const created = await prisma.resellerTerms.create({ data: { version: parsed.data.version, title: latest?.title ?? "Reseller terms and conditions", body: latest?.body ?? "## 1. About these terms\n\n", createdByUserId: staff.id }, select: { id: true } });
  await recordAudit({ actorId: staff.id, action: "reseller.terms.drafted", entityType: "ResellerTerms", entityId: created.id });
  revalidatePath("/admin/reseller-terms");
  return { status: "success", message: "Draft created from the latest version." };
}

export async function saveTermsDraft(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "");
  if (title.length < 3) return fail("Give the terms a title.");
  if (body.trim().length < 50) return fail("The terms are empty.");
  const draft = await prisma.resellerTerms.findUnique({ where: { id }, select: { status: true } });
  if (!draft) return fail("That version no longer exists.");
  if (draft.status !== "DRAFT") return fail("A published version cannot be edited: what applicants accepted must stay as they saw it. Start a new version instead.");
  await prisma.resellerTerms.update({ where: { id }, data: { title, body } });
  await recordAudit({ actorId: staff.id, action: "reseller.terms.edited", entityType: "ResellerTerms", entityId: id });
  revalidatePath("/admin/reseller-terms");
  return { status: "success", message: "Draft saved." };
}

export async function publishTermsVersion(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await guard({ capability: "resellers.approve" });
  if (isFailure(staff)) return staff;
  // The terms bind the whole business, so publishing is for a director or an administrator.
  if (!["ADMIN", "DIRECTOR"].includes(staff.role ?? "")) return fail("Only a director or an administrator can publish the terms.");
  const id = String(formData.get("id") ?? "");
  const result = await publishTerms({ id, userId: staff.id });
  if (!result.ok) return fail(result.error);
  await recordAudit({ actorId: staff.id, action: "reseller.terms.published", entityType: "ResellerTerms", entityId: id });
  revalidatePath("/admin/reseller-terms");
  revalidatePath("/partner/terms");
  return { status: "success", message: "Published. Applicants will now be asked to accept this version." };
}
