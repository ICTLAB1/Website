"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { canInCompany } from "@/lib/auth/capabilities";
import { requireUser } from "@/lib/auth/guards";
import { hit } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/db";
import { notifyResellerApplied, notifyResellerOrderPlaced } from "@/lib/emails/reseller";
import { notifyInternal } from "@/lib/mail";
import { emailOrderUpdate } from "@/lib/reseller/notify";
import { COUNTRIES, countryName, KYC_LABEL_ALL, suggestedCurrency, suggestedTaxMode } from "@/lib/reseller/countries";
import { isValidGstin, normaliseGstin } from "@/lib/gstin";
import { claimInvite, attachKyc, removeKyc, saveDraft, submitApplication } from "@/lib/reseller/onboarding";
import { cancelByReseller, ownCustomer, placeOrder, requestChange, resellerForCompany } from "@/lib/reseller/service";
import { addressSchema, agreementSchema, identityErrors, applicationSchema, customerSchema, messageSchema, onboardingDraftSchema, placeOrderSchema, submitSchema } from "@/lib/reseller/validation";
import type { ResellerKycKind } from "@prisma/client";

/**
 * Partner-portal server actions.
 *
 * Each one re-resolves the signed-in user and, from that user's company, the
 * reseller account, and uses only that. A customer id or an order reference in
 * a form is looked up *within* that reseller, never trusted by itself, so a
 * reseller cannot name another reseller's customer or read another's order.
 */

const fail = (message: string, fieldErrors?: Record<string, string[]>): AdminActionState => ({ status: "error", message, fieldErrors });

function flatten(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(error.flatten().fieldErrors)) if (value?.length) out[key] = value;
  return out;
}

/**
 * The approved reseller this user may act for, or null. Acting (adding customers,
 * ordering, withdrawing) needs the company's "orders.act" right, so a viewer or
 * IT-only colleague can look at the portal but not spend the company's credit.
 */
async function approvedReseller(user: { id: string; companyId: string | null; companyRole: import("@prisma/client").CompanyRole }) {
  if (!canInCompany(user, "orders.act")) return null;
  const account = await resellerForCompany(user.companyId);
  if (!account || account.status !== "APPROVED") return null;
  return { account, userId: user.id };
}

export async function startOnboarding(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/onboarding");
  if (!user.companyId) return fail("Add your company to your account first.");
  const country = String(formData.get("country") ?? "");
  if (!COUNTRIES.some((c) => c.code === country)) return fail("Choose your country.");
  const existing = await prisma.resellerAccount.findUnique({ where: { companyId: user.companyId }, select: { id: true, status: true, inviteId: true, decidedAt: true } });
  if (existing && !["DRAFT", "INFO_REQUESTED"].includes(existing.status)) return fail("This application can no longer be edited.");
  const defaults = existing?.inviteId || existing?.decidedAt ? {} : { billingCurrency: suggestedCurrency(country), taxMode: suggestedTaxMode(country) };
  if (existing) await prisma.resellerAccount.update({ where: { id: existing.id }, data: { country, ...defaults } });
  else await prisma.resellerAccount.create({ data: { companyId: user.companyId, applicantUserId: user.id, status: "DRAFT", country, contactName: user.name ?? "", contactEmail: user.email, ...defaults } });
  await prisma.company.update({ where: { id: user.companyId }, data: { country: countryName(country) } });
  revalidatePath("/partner/onboarding");
  return { status: "success", message: "Saved." };
}

export async function saveOnboarding(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/onboarding");
  if (!user.companyId) return fail("Add your company to your account first.");
  if (!hit(`reseller-onboard:${user.id}`, 40, 3600).allowed) return fail("Too many saves. Please try again shortly.");
  const raw = Object.fromEntries(formData);
  const parsed = onboardingDraftSchema.safeParse(raw);
  const address = addressSchema.safeParse(raw);
  const identity = parsed.success ? identityErrors(parsed.data.country, parsed.data.taxId, parsed.data.pan) : {};
  if (!parsed.success || !address.success || Object.keys(identity).length > 0) {
    const errors = { ...(parsed.success ? {} : flatten(parsed.error)), ...(address.success ? {} : flatten(address.error)), ...identity };
    return fail("Please check the highlighted fields.", errors);
  }
  const result = await saveDraft({ user: { id: user.id, companyId: user.companyId }, form: parsed.data, address: address.data });
  if (!result.ok) return fail(result.error);
  revalidatePath("/partner/onboarding");
  return { status: "success", message: "Saved. You can leave and come back; your application stays as a draft until you submit." };
}

export async function uploadKycDocument(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/onboarding");
  if (!user.companyId) return fail("Add your company to your account first.");
  if (!hit(`reseller-kyc:${user.id}`, 30, 3600).allowed) return fail("Too many uploads. Please try again shortly.");
  const account = await prisma.resellerAccount.findUnique({ where: { companyId: user.companyId }, select: { id: true } });
  if (!account) return fail("Save your business details first, then upload documents.");
  const kind = String(formData.get("kind") ?? "");
  if (!Object.keys(KYC_LABEL_ALL).includes(kind)) return fail("Choose what this document is.");
  const file = formData.get("document");
  if (!(file instanceof File)) return fail("Choose a file.");
  const result = await attachKyc({ accountId: account.id, companyId: user.companyId, userId: user.id, kind: kind as ResellerKycKind, file });
  if (!result.ok) return fail(result.error);
  revalidatePath("/partner/onboarding");
  return { status: "success", message: "Uploaded." };
}

export async function removeKycDocument(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/onboarding");
  if (!user.companyId) return fail("Add your company to your account first.");
  const account = await prisma.resellerAccount.findUnique({ where: { companyId: user.companyId }, select: { id: true } });
  if (!account) return fail("No application found.");
  const result = await removeKyc({ accountId: account.id, companyId: user.companyId, documentRef: String(formData.get("documentRef") ?? "") });
  if (!result.ok) return fail(result.error);
  revalidatePath("/partner/onboarding");
  return { status: "success", message: "Removed." };
}

export async function submitOnboarding(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/onboarding");
  if (!user.companyId) return fail("Add your company to your account first.");
  const declared = submitSchema.safeParse(Object.fromEntries(formData));
  if (!declared.success) return fail(declared.error.issues[0]?.message ?? "Please accept the terms.");
  const result = await submitApplication({ companyId: user.companyId });
  if (!result.ok) return fail(result.error);
  const account = await prisma.resellerAccount.findUnique({ where: { id: result.id }, select: { contactName: true, contactEmail: true, company: { select: { name: true } } } });
  await recordAudit({ actorId: user.id, action: "reseller.applied", entityType: "ResellerAccount", entityId: result.id });
  if (account) await notifyResellerApplied({ company: account.company.name, contactName: account.contactName, contactEmail: account.contactEmail });
  revalidatePath("/partner");
  revalidatePath("/partner/onboarding");
  return { status: "success", message: "Submitted. We will review it and email you." };
}

export async function claimResellerInvite(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/apply");
  if (!user.companyId) return fail("Add your company to your account first, then use your invitation.");
  const result = await claimInvite({ token: String(formData.get("token") ?? ""), user: { id: user.id, email: user.email, name: user.name ?? null, companyId: user.companyId } });
  if (!result.ok) return fail(result.error);
  await recordAudit({ actorId: user.id, action: "reseller.invite.claimed", entityType: "ResellerAccount" });
  revalidatePath("/partner");
  redirect("/partner/onboarding");
}

export async function addResellerCustomer(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/customers");
  const ctx = await approvedReseller(user);
  if (!ctx) return fail("Your reseller account is not active.");

  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));

  if (parsed.data.country === "IN" && parsed.data.gstin && !isValidGstin(normaliseGstin(parsed.data.gstin))) return fail("Enter a valid 15-character GSTIN, or leave it blank.", { gstin: ["Not a valid GSTIN."] });

  const duplicate = await prisma.resellerCustomer.findFirst({ where: { resellerId: ctx.account.id, tenantDomain: parsed.data.tenantDomain, deletedAt: null }, select: { id: true } });
  if (duplicate) return fail("You already have a customer with that domain.", { tenantDomain: ["Already on your account."] });

  const created = await prisma.resellerCustomer.create({
    data: {
      resellerId: ctx.account.id,
      name: parsed.data.name,
      tenantDomain: parsed.data.tenantDomain,
      country: parsed.data.country,
      gstin: parsed.data.gstin ? parsed.data.gstin.toUpperCase() : null,
      contactName: parsed.data.contactName || null,
      contactEmail: parsed.data.contactEmail || null,
      notes: parsed.data.notes || null,
    },
    select: { id: true },
  });
  await recordAudit({ actorId: user.id, action: "reseller.customer.added", entityType: "ResellerCustomer", entityId: created.id });
  revalidatePath("/partner/customers");
  return { status: "success", message: "Customer added. Record their Microsoft agreement before ordering." };
}

export async function recordCustomerAgreement(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/customers");
  const ctx = await approvedReseller(user);
  if (!ctx) return fail("Your reseller account is not active.");

  const parsed = agreementSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));

  const customer = await ownCustomer(ctx.account.id, parsed.data.customerId);
  if (!customer) return fail("That customer was not found on your account.");

  await prisma.resellerCustomer.update({ where: { id: customer.id }, data: { agreementAcceptedAt: new Date(), agreementAcceptedBy: parsed.data.attestedBy } });
  await recordAudit({ actorId: user.id, action: "reseller.customer.agreement", entityType: "ResellerCustomer", entityId: customer.id, metadata: { attestedBy: parsed.data.attestedBy } });
  revalidatePath("/partner/customers");
  return { status: "success", message: "Recorded. You can now order for this customer." };
}

export async function placeResellerOrder(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/marketplace");
  const ctx = await approvedReseller(user);
  if (!ctx) return fail("Your reseller account is not active, so orders cannot be placed.");
  if (!hit(`reseller-order:${user.id}`, 20, 3600).allowed) return fail("Too many orders in a short time. Please try again shortly.");

  const lines: Array<{ variantId: string; seats: string }> = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("seats_") || typeof value !== "string" || value.trim() === "" || Number(value) === 0) continue;
    lines.push({ variantId: key.slice("seats_".length), seats: value });
  }
  const parsed = placeOrderSchema.safeParse({ customerId: formData.get("customerId"), lines, note: formData.get("note") ?? "" });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the order.", flatten(parsed.error));

  const result = await placeOrder({ account: ctx.account, placedByUserId: user.id, customerId: parsed.data.customerId, lines: parsed.data.lines, note: parsed.data.note, customerRef: String(formData.get("customerRef") ?? "").trim().slice(0, 60) || null });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: user.id, action: "reseller.order.placed", entityType: "ResellerOrder", entityId: result.reference, metadata: { totalMinor: result.totalMinor } });
  await notifyResellerOrderPlaced({
    reference: result.reference,
    company: ctx.account.company.name,
    customer: result.customerName,
    totalMinor: result.totalMinor,
    currency: result.currency,
    contactEmail: ctx.account.contactEmail,
    contactName: ctx.account.contactName,
  });
  revalidatePath("/partner");
  revalidatePath("/partner/orders");
  return { status: "success", message: `Order ${result.reference} placed. Track it under Orders.` };
}

export async function cancelResellerOrder(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/orders");
  const account = canInCompany(user, "orders.act") ? await resellerForCompany(user.companyId) : null;
  if (!account) return fail("You do not have permission to withdraw orders for this company.");

  const reference = String(formData.get("reference") ?? "");
  const result = await cancelByReseller({ resellerId: account.id, reference, userId: user.id });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: user.id, action: "reseller.order.withdrawn", entityType: "ResellerOrder", entityId: reference });
  await emailOrderUpdate(reference, "Order withdrawn", "You withdrew this order before we picked it up. Its charge has been reversed on your statement.");
  revalidatePath("/partner/orders");
  revalidatePath(`/partner/orders/${reference}`);
  return { status: "success", message: "Order withdrawn and its charge reversed." };
}

const changeSchema = z.object({
  lineId: z.string().min(1),
  kind: z.enum(["REDUCE_SEATS", "CANCEL", "RENEW", "OTHER"]),
  seats: z.coerce.number().int().min(1).max(10000).optional().or(z.literal("").transform(() => undefined)),
  note: z.string().trim().max(1000).optional(),
});

export async function requestSubscriptionChange(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/orders");
  const ctx = await approvedReseller(user);
  if (!ctx) return fail("Your reseller account is not active, or you do not have permission to request changes.");
  if (!hit(`reseller-change:${user.id}`, 20, 3600).allowed) return fail("Too many requests. Please try again shortly.");

  const parsed = changeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the request.", flatten(parsed.error));
  const result = await requestChange({ resellerId: ctx.account.id, userId: user.id, lineId: parsed.data.lineId, kind: parsed.data.kind, seats: parsed.data.seats ?? null, note: parsed.data.note });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: user.id, action: "reseller.change.requested", entityType: "ResellerOrder", entityId: result.orderReference, metadata: { kind: parsed.data.kind } });
  await emailOrderUpdate(result.orderReference, "We received your change request", `We have your request to ${parsed.data.kind.toLowerCase().replace("_", " ")}${parsed.data.seats ? ` (keeping ${parsed.data.seats} seats)` : ""}. We will reply on this order.`);
  await notifyInternal({ subject: `Reseller change request: ${result.orderReference}`, text: `${ctx.account.company.name} asked to ${parsed.data.kind.toLowerCase().replace("_", " ")} on order ${result.orderReference}. Open Admin, Reseller orders, Change requests.` });
  revalidatePath(`/partner/orders/${result.orderReference}`);
  return { status: "success", message: "Request sent. We will reply on this order." };
}

const updateCustomerSchema = customerSchema.extend({ customerId: z.string().min(1) });

export async function updateResellerCustomer(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/customers");
  const ctx = await approvedReseller(user);
  if (!ctx) return fail("Your reseller account is not active, or you do not have permission to edit customers.");
  const parsed = updateCustomerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));
  const customer = await ownCustomer(ctx.account.id, parsed.data.customerId);
  if (!customer) return fail("That customer was not found on your account.");
  // The domain is what the Microsoft agreement and every order are tied to; changing it would void the recorded acceptance.
  if (parsed.data.tenantDomain !== customer.tenantDomain) return fail("A customer's tenant domain cannot be changed. Archive this customer and add a new one.", { tenantDomain: ["Cannot be changed."] });
  if (parsed.data.country === "IN" && parsed.data.gstin && !isValidGstin(normaliseGstin(parsed.data.gstin))) return fail("Enter a valid 15-character GSTIN, or leave it blank.", { gstin: ["Not a valid GSTIN."] });
  await prisma.resellerCustomer.update({ where: { id: customer.id }, data: { name: parsed.data.name, country: parsed.data.country, gstin: parsed.data.gstin ? parsed.data.gstin.toUpperCase() : null, contactName: parsed.data.contactName || null, contactEmail: parsed.data.contactEmail || null, notes: parsed.data.notes || null } });
  await recordAudit({ actorId: user.id, action: "reseller.customer.updated", entityType: "ResellerCustomer", entityId: customer.id });
  revalidatePath("/partner/customers");
  return { status: "success", message: "Saved." };
}

export async function archiveResellerCustomer(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/customers");
  const ctx = await approvedReseller(user);
  if (!ctx) return fail("Your reseller account is not active, or you do not have permission to archive customers.");
  const customer = await ownCustomer(ctx.account.id, String(formData.get("customerId") ?? ""));
  if (!customer) return fail("That customer was not found on your account.");
  const open = await prisma.resellerOrder.count({ where: { customerId: customer.id, status: { in: ["PLACED", "SUBMITTED", "NEEDS_ATTENTION"] } } });
  if (open > 0) return fail("This customer has orders in progress. Archive them once those are finished.");
  await prisma.resellerCustomer.update({ where: { id: customer.id }, data: { deletedAt: new Date() } });
  await recordAudit({ actorId: user.id, action: "reseller.customer.archived", entityType: "ResellerCustomer", entityId: customer.id });
  revalidatePath("/partner/customers");
  return { status: "success", message: "Customer archived. Their past orders and invoices stay on record." };
}

const contactSchema = applicationSchema.pick({ contactName: true, contactEmail: true, contactPhone: true });

export async function updateResellerContact(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/account");
  if (!canInCompany(user, "people.manage")) return fail("Only a company administrator can change the reseller contact.");
  const account = await resellerForCompany(user.companyId);
  if (!account) return fail("You do not have a reseller account.");
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));
  await prisma.resellerAccount.update({ where: { id: account.id }, data: { contactName: parsed.data.contactName, contactEmail: parsed.data.contactEmail, contactPhone: parsed.data.contactPhone || null } });
  await recordAudit({ actorId: user.id, action: "reseller.contact.updated", entityType: "ResellerAccount", entityId: account.id });
  revalidatePath("/partner/account");
  return { status: "success", message: "Contact saved. Order emails go to this address." };
}

export async function sendOrderMessage(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/orders");
  const account = await resellerForCompany(user.companyId);
  if (!account) return fail("You do not have a reseller account.");
  if (!hit(`reseller-msg:${user.id}`, 30, 3600).allowed) return fail("Too many messages. Please try again shortly.");
  const parsed = messageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Write a message.");
  const order = await prisma.resellerOrder.findFirst({ where: { reference: parsed.data.reference, resellerId: account.id }, select: { id: true } });
  if (!order) return fail("That order was not found.");
  await prisma.resellerOrderMessage.create({ data: { orderId: order.id, authorKind: "reseller", authorUserId: user.id, body: parsed.data.body } });
  await emailOrderUpdate(parsed.data.reference, "We received your message", `You wrote: ${parsed.data.body}`);
  await notifyInternal({ subject: `Reseller message on ${parsed.data.reference}`, text: `${account.company.name}: ${parsed.data.body}\n\nReply in Admin, Reseller orders, ${parsed.data.reference}.` });
  revalidatePath(`/partner/orders/${parsed.data.reference}`);
  return { status: "success", message: "Sent. We will reply here and by email." };
}
