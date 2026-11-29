"use server";

import { revalidatePath } from "next/cache";

import { guard, isFailure } from "@/lib/admin/guard";
import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { notifyResellerDecision, notifyResellerOrderStatus } from "@/lib/emails/reseller";
import { decideApplication, moveOrder, recordLedgerEntry } from "@/lib/reseller/service";
import { decisionSchema, ledgerSchema, tierSchema } from "@/lib/reseller/validation";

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

  const result = await decideApplication({
    accountId,
    decision: parsed.data.decision,
    tierId: parsed.data.tierId || null,
    creditLimitMinor: parsed.data.creditLimitRupees !== undefined ? Math.round(parsed.data.creditLimitRupees * 100) : undefined,
    decisionNote: parsed.data.decisionNote || null,
    kycNotes: parsed.data.kycNotes ?? undefined,
    decidedByUserId: staff.id,
  });
  if (!result.ok) return fail(result.error);

  await recordAudit({ actorId: staff.id, action: `reseller.${parsed.data.decision.toLowerCase()}`, entityType: "ResellerAccount", entityId: accountId, metadata: { status: result.status } });
  const account = await prisma.resellerAccount.findUnique({ where: { id: accountId }, select: { contactEmail: true, contactName: true, company: { select: { name: true } } } });
  if (account) {
    const label = { APPROVE: "APPROVED", REJECT: "REJECTED", SUSPEND: "SUSPENDED", REINSTATE: "REINSTATED" } as const;
    await notifyResellerDecision({ to: account.contactEmail, contactName: account.contactName, company: account.company.name, decision: label[parsed.data.decision], note: parsed.data.decisionNote || null });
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
  revalidatePath(`/admin/resellers/${resellerId}`);
  return { status: "success", message: "Ledger entry recorded." };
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
  const order = await prisma.resellerOrder.findUnique({ where: { reference }, select: { reseller: { select: { contactEmail: true, contactName: true } } } });
  if (order) {
    await notifyResellerOrderStatus({ reference, statusLabel: result.statusLabel, contactEmail: order.reseller.contactEmail, contactName: order.reseller.contactName, message: String(formData.get("message") ?? "") || null });
  }
  revalidatePath("/admin/reseller-orders");
  revalidatePath(`/admin/reseller-orders/${reference}`);
  return { status: "success", message: `Order is now ${result.statusLabel.toLowerCase()}.` };
}
