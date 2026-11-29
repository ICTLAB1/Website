"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { canInCompany } from "@/lib/auth/capabilities";
import { requireUser } from "@/lib/auth/guards";
import { hit } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/db";
import { notifyResellerApplied, notifyResellerOrderPlaced } from "@/lib/emails/reseller";
import { notifyInternal } from "@/lib/mail";
import { cancelByReseller, createApplication, ownCustomer, placeOrder, requestChange, resellerForCompany } from "@/lib/reseller/service";
import { agreementSchema, applicationSchema, customerSchema, placeOrderSchema } from "@/lib/reseller/validation";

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

export async function applyAsReseller(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/apply");
  if (!user.companyId) return fail("Add your company to your account first, then apply.");
  if (!hit(`reseller-apply:${user.id}`, 5, 3600).allowed) return fail("Too many attempts. Please try again later.");

  const parsed = applicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));

  const result = await createApplication({
    companyId: user.companyId,
    applicantUserId: user.id,
    contactName: parsed.data.contactName,
    contactEmail: parsed.data.contactEmail,
    contactPhone: parsed.data.contactPhone,
    businessNote: parsed.data.businessNote,
  });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: user.id, action: "reseller.applied", entityType: "ResellerAccount", entityId: result.id });
  await notifyResellerApplied({ company: user.companyName ?? "A company", contactName: parsed.data.contactName, contactEmail: parsed.data.contactEmail });
  revalidatePath("/partner");
  return { status: "success", message: "Application received. We will review it and email you." };
}

export async function addResellerCustomer(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await requireUser("/partner/customers");
  const ctx = await approvedReseller(user);
  if (!ctx) return fail("Your reseller account is not active.");

  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", flatten(parsed.error));

  const duplicate = await prisma.resellerCustomer.findFirst({ where: { resellerId: ctx.account.id, tenantDomain: parsed.data.tenantDomain, deletedAt: null }, select: { id: true } });
  if (duplicate) return fail("You already have a customer with that domain.", { tenantDomain: ["Already on your account."] });

  const created = await prisma.resellerCustomer.create({
    data: {
      resellerId: ctx.account.id,
      name: parsed.data.name,
      tenantDomain: parsed.data.tenantDomain,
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

  const result = await placeOrder({ account: ctx.account, placedByUserId: user.id, customerId: parsed.data.customerId, lines: parsed.data.lines, note: parsed.data.note });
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
  await prisma.resellerCustomer.update({ where: { id: customer.id }, data: { name: parsed.data.name, gstin: parsed.data.gstin ? parsed.data.gstin.toUpperCase() : null, contactName: parsed.data.contactName || null, contactEmail: parsed.data.contactEmail || null, notes: parsed.data.notes || null } });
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
