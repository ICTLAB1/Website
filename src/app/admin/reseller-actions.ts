"use server";

import { revalidatePath } from "next/cache";

import { guard, isFailure } from "@/lib/admin/guard";
import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { notifyResellerDecision, notifyResellerOrderStatus } from "@/lib/emails/reseller";
import { parseImport } from "@/lib/reseller/csv";
import { decideApplication, moveOrder, recordLedgerEntry, resolveChange, updateChannel } from "@/lib/reseller/service";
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
  const reseller = await prisma.resellerAccount.findUnique({ where: { id: result.resellerId }, select: { contactEmail: true, contactName: true } });
  if (reseller) await notifyResellerOrderStatus({ reference: result.orderReference, statusLabel: outcome === "DONE" ? "Change completed" : "Change declined", contactEmail: reseller.contactEmail, contactName: reseller.contactName, message: resolution });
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
      const owner = await prisma.resellerAccount.findUnique({ where: { id: result.resellerId }, select: { contactEmail: true, contactName: true } });
      if (owner) await notifyResellerOrderStatus({ reference, statusLabel: result.statusLabel, contactEmail: owner.contactEmail, contactName: owner.contactName, message });
    } else report.push(`${reference}: ${result.error}`);
  }
  revalidatePath("/admin/reseller-orders");
  return { status: report.length > 0 && applied === 0 ? "error" : "success", message: `${applied} order${applied === 1 ? "" : "s"} updated.${report.length ? ` Not applied: ${report.join(" ")}` : ""}` };
}
