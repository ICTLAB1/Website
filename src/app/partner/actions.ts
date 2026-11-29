"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/guards";
import { hit } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/db";
import { notifyResellerApplied, notifyResellerOrderPlaced } from "@/lib/emails/reseller";
import { cancelByReseller, createApplication, ownCustomer, placeOrder, resellerForCompany } from "@/lib/reseller/service";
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

async function approvedReseller(userId: string, companyId: string | null | undefined) {
  const account = await resellerForCompany(companyId);
  if (!account || account.status !== "APPROVED") return null;
  return { account, userId };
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
  const ctx = await approvedReseller(user.id, user.companyId);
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
  const ctx = await approvedReseller(user.id, user.companyId);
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
  const ctx = await approvedReseller(user.id, user.companyId);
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
  const account = await resellerForCompany(user.companyId);
  if (!account) return fail("You do not have a reseller account.");

  const reference = String(formData.get("reference") ?? "");
  const result = await cancelByReseller({ resellerId: account.id, reference, userId: user.id });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: user.id, action: "reseller.order.withdrawn", entityType: "ResellerOrder", entityId: reference });
  revalidatePath("/partner/orders");
  revalidatePath(`/partner/orders/${reference}`);
  return { status: "success", message: "Order withdrawn and its charge reversed." };
}
