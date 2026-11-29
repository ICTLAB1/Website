import "server-only";

import type { ResellerKycKind, ResellerStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { MAX_DOCUMENT_BYTES, storeDocument } from "@/lib/documents";
import { onboardingGaps } from "@/lib/reseller/validation";

/**
 * Reseller onboarding: an application that is saved as a draft, completed with
 * the company's registration details and KYC documents, then submitted for a
 * person to decide. Staff can send it back for more information, in which case
 * the applicant edits and submits again.
 *
 * Registration facts (legal name, GSTIN, PAN, address) are written to the
 * applicant's `Company`, so they are the same facts the rest of the site uses,
 * not a second copy that can drift.
 */

export const EDITABLE: readonly ResellerStatus[] = ["DRAFT", "INFO_REQUESTED"];
export const INVITE_DAYS = 14;

export const KYC_LABEL: Record<ResellerKycKind, string> = {
  GST_CERTIFICATE: "GST registration certificate",
  PAN: "PAN card",
  INCORPORATION: "Certificate of incorporation or shop licence",
  CANCELLED_CHEQUE: "Cancelled cheque",
  MICROSOFT_PARTNER: "Microsoft partner certificate",
  OTHER: "Other",
};

export async function loadOnboarding(companyId: string) {
  const account = await prisma.resellerAccount.findUnique({
    where: { companyId },
    include: { company: true, tier: true, kycDocuments: { orderBy: { createdAt: "asc" } } },
  });
  if (!account) return null;
  const docs = account.kycDocuments.length
    ? await prisma.document.findMany({ where: { reference: { in: account.kycDocuments.map((d) => d.documentRef) }, deletedAt: null }, select: { reference: true, filename: true, bytes: true, verifiedAt: true } })
    : [];
  const byRef = new Map(docs.map((d) => [d.reference, d]));
  return { account, documents: account.kycDocuments.flatMap((k) => (byRef.has(k.documentRef) ? [{ ...k, ...byRef.get(k.documentRef)! }] : [])) };
}

export function gapsFor(loaded: NonNullable<Awaited<ReturnType<typeof loadOnboarding>>>): string[] {
  const { account, documents } = loaded;
  return onboardingGaps({
    gstin: account.company.gstin,
    pan: account.company.pan,
    yearsInBusiness: account.yearsInBusiness,
    businessNote: account.businessNote,
    kinds: documents.map((d) => d.kind),
    addressLine1: account.company.addressLine1,
    city: account.company.city,
    state: account.company.state,
    postcode: account.company.postcode,
  });
}

export async function saveDraft(input: {
  user: { id: string; companyId: string };
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  tradeName?: string;
  website?: string;
  mpnId?: string;
  yearsInBusiness?: number;
  expectedMonthlySeats?: number;
  businessNote?: string;
  gstin?: string;
  pan?: string;
  address: { addressLine1: string; city: string; state: string; postcode: string };
}): Promise<{ ok: true; status: ResellerStatus } | { ok: false; error: string }> {
  const existing = await prisma.resellerAccount.findUnique({ where: { companyId: input.user.companyId }, select: { id: true, status: true } });
  if (existing && !EDITABLE.includes(existing.status)) return { ok: false, error: "This application can no longer be edited." };

  const details = {
    contactName: input.contactName,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone || null,
    tradeName: input.tradeName || null,
    website: input.website || null,
    mpnId: input.mpnId || null,
    yearsInBusiness: input.yearsInBusiness ?? null,
    expectedMonthlySeats: input.expectedMonthlySeats ?? null,
    businessNote: input.businessNote || null,
  };
  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: input.user.companyId },
      data: { gstin: input.gstin ? input.gstin.toUpperCase() : null, pan: input.pan ? input.pan.toUpperCase() : null, ...input.address },
    });
    if (existing) await tx.resellerAccount.update({ where: { id: existing.id }, data: details });
    else await tx.resellerAccount.create({ data: { companyId: input.user.companyId, applicantUserId: input.user.id, status: "DRAFT", ...details } });
  });
  return { ok: true, status: existing?.status ?? "DRAFT" };
}

export async function attachKyc(input: { accountId: string; companyId: string; userId: string; kind: ResellerKycKind; file: File }): Promise<{ ok: true } | { ok: false; error: string }> {
  const account = await prisma.resellerAccount.findFirst({ where: { id: input.accountId, companyId: input.companyId }, select: { status: true } });
  if (!account || !EDITABLE.includes(account.status)) return { ok: false, error: "Documents can only be added while the application is open for editing." };
  if (input.file.size === 0) return { ok: false, error: "Choose a file." };
  if (input.file.size > MAX_DOCUMENT_BYTES) return { ok: false, error: "That file is larger than 10 MB." };
  const count = await prisma.resellerKycDocument.count({ where: { accountId: input.accountId } });
  if (count >= 12) return { ok: false, error: "That is the most documents one application can carry." };
  const stored = await storeDocument({ buffer: Buffer.from(await input.file.arrayBuffer()), filename: input.file.name, kind: "OTHER", companyId: input.companyId, userId: input.userId, note: `Reseller KYC: ${KYC_LABEL[input.kind]}` });
  if (!stored.ok) return { ok: false, error: stored.reason === "unsupported" ? "We could not read that file. Send a PDF, an image or an Office document." : "That file could not be stored. Please try again." };
  await prisma.resellerKycDocument.create({ data: { accountId: input.accountId, kind: input.kind, documentRef: stored.document.reference } });
  return { ok: true };
}

export async function removeKyc(input: { accountId: string; companyId: string; documentRef: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const row = await prisma.resellerKycDocument.findFirst({ where: { documentRef: input.documentRef, accountId: input.accountId, account: { companyId: input.companyId, status: { in: [...EDITABLE] } } } });
  if (!row) return { ok: false, error: "That document was not found, or the application is locked." };
  await prisma.resellerKycDocument.delete({ where: { id: row.id } });
  // The file is archived, not erased: staff may still need to see what was sent.
  await prisma.document.updateMany({ where: { reference: input.documentRef }, data: { deletedAt: new Date() } });
  return { ok: true };
}

export async function submitApplication(input: { companyId: string }): Promise<{ ok: true; id: string } | { ok: false; error: string; gaps?: string[] }> {
  const loaded = await loadOnboarding(input.companyId);
  if (!loaded) return { ok: false, error: "Start your application first." };
  if (!EDITABLE.includes(loaded.account.status)) return { ok: false, error: "This application has already been submitted." };
  const gaps = gapsFor(loaded);
  if (gaps.length > 0) return { ok: false, error: `Before you submit, please add: ${gaps.join(", ")}.`, gaps };
  await prisma.resellerAccount.update({
    where: { id: loaded.account.id },
    data: { status: "APPLIED", submittedAt: new Date(), agreementVersion: "reseller-terms-2026-11", agreementAcceptedAt: new Date(), infoRequest: null },
  });
  return { ok: true, id: loaded.account.id };
}

/* ───────────────────────── invitations ───────────────────────── */

export async function createInvite(input: { email: string; companyName?: string | null; tierId?: string | null; creditLimitMinor: number; note?: string | null; createdByUserId: string }) {
  const token = generateToken(32);
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 86_400_000);
  const invite = await prisma.resellerInvite.create({
    data: { tokenHash: hashToken(token), email: input.email, companyName: input.companyName || null, tierId: input.tierId || null, creditLimitMinor: input.creditLimitMinor, note: input.note || null, expiresAt, createdByUserId: input.createdByUserId },
    select: { id: true },
  });
  return { id: invite.id, token, expiresAt };
}

export async function inviteForToken(token: string) {
  const invite = await prisma.resellerInvite.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!invite || invite.usedAt || invite.expiresAt.getTime() < Date.now()) return null;
  return invite;
}

/** Turns an invitation into a draft application for the signed-in user's company, carrying the tier and credit staff chose. */
export async function claimInvite(input: { token: string; user: { id: string; email: string; name: string | null; companyId: string } }): Promise<{ ok: true } | { ok: false; error: string }> {
  const invite = await inviteForToken(input.token);
  if (!invite) return { ok: false, error: "This invitation has expired or has already been used. Ask us for a new one." };
  if (invite.email.toLowerCase() !== input.user.email.toLowerCase()) return { ok: false, error: `This invitation was sent to ${invite.email}. Sign in with that address to use it.` };
  const existing = await prisma.resellerAccount.findUnique({ where: { companyId: input.user.companyId }, select: { id: true } });
  if (existing) return { ok: false, error: "Your company already has a reseller application." };
  await prisma.$transaction(async (tx) => {
    await tx.resellerAccount.create({
      data: { companyId: input.user.companyId, applicantUserId: input.user.id, status: "DRAFT", contactName: input.user.name ?? "", contactEmail: input.user.email, tierId: invite.tierId, creditLimitMinor: invite.creditLimitMinor, inviteId: invite.id },
    });
    await tx.resellerInvite.update({ where: { id: invite.id }, data: { usedAt: new Date() } });
  });
  return { ok: true };
}
