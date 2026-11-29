import "server-only";

import { prisma } from "@/lib/db";
import { approvalBlockers, checklistFor, type CheckRecord } from "@/lib/reseller/compliance";
import { loadOnboarding, riskOf, logEvent } from "@/lib/reseller/onboarding";

/** Everything the review page and the approval gate need to know about an applicant's compliance position. */
export async function complianceFor(accountId: string) {
  const account = await prisma.resellerAccount.findUnique({ where: { id: accountId }, select: { companyId: true } });
  if (!account) return null;
  const loaded = await loadOnboarding(account.companyId);
  if (!loaded) return null;
  const risk = riskOf(loaded.account);
  const items = checklistFor(loaded.account.country, risk.level);
  const rows = await prisma.resellerComplianceCheck.findMany({ where: { accountId } });
  const records: CheckRecord[] = rows.map((r) => ({ key: r.key, status: r.status, note: r.note }));
  const blockers = approvalBlockers(items, records, risk);
  // Documents must each be marked as checked too: the checklist item says "reviewed", this makes it true.
  const unchecked = loaded.documents.filter((d) => !d.verifiedAt).length;
  if (unchecked > 0 && risk.level !== "BLOCKED") blockers.push(`${unchecked} uploaded document${unchecked === 1 ? " is" : "s are"} not marked as checked.`);
  const verified = Boolean(loaded.account.contactEmailVerifiedAt) && loaded.account.contactEmailVerified?.toLowerCase() === loaded.account.contactEmail.toLowerCase();
  if (!verified) blockers.push("The official email is not verified.");
  return { loaded, risk, items, rows, blockers };
}

export async function setCheck(input: { accountId: string; key: string; status: "PENDING" | "PASSED" | "FAILED" | "NOT_APPLICABLE"; note: string; actorUserId: string; actorRole: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const c = await complianceFor(input.accountId);
  if (!c) return { ok: false, error: "That application no longer exists." };
  const item = c.items.find((i) => i.key === input.key);
  if (!item) return { ok: false, error: "That check does not apply to this applicant." };
  if (input.status !== "PENDING" && input.note.trim().length < 3) return { ok: false, error: "Record what was checked and what you found." };
  if (input.key === "DIRECTOR" && input.status === "PASSED" && !["ADMIN", "DIRECTOR"].includes(input.actorRole)) return { ok: false, error: "Only a director or an administrator can give the director's sign-off." };
  await prisma.resellerComplianceCheck.upsert({
    where: { accountId_key: { accountId: input.accountId, key: input.key } },
    create: { accountId: input.accountId, key: input.key, status: input.status, note: input.note.trim() || null, checkedByUserId: input.actorUserId, checkedAt: new Date() },
    update: { status: input.status, note: input.note.trim() || null, checkedByUserId: input.actorUserId, checkedAt: new Date() },
  });
  await logEvent(input.accountId, "check", `${item.label}: ${input.status.toLowerCase().replace("_", " ")}.`, { kind: "staff", userId: input.actorUserId });
  return { ok: true };
}
