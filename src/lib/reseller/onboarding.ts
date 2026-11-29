import "server-only";

import { Prisma, type ResellerKycKind, type ResellerStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { MAX_DOCUMENT_BYTES, storeDocument } from "@/lib/documents";
import { onboardingGaps } from "@/lib/reseller/validation";
import { countryName, KYC_LABEL_ALL, requiredDocuments, suggestedCurrency, suggestedTaxMode } from "@/lib/reseller/countries";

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

export const KYC_LABEL = KYC_LABEL_ALL;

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
  const refs = Array.isArray(account.references) ? (account.references as Array<{ name?: string; email?: string }>).filter((r) => r?.name && r?.email) : [];
  return onboardingGaps(
    {
      country: account.country,
      taxId: account.taxId,
      pan: account.company.pan,
      entityType: account.entityType,
      registrationNumber: account.registrationNumber,
      yearsInBusiness: account.yearsInBusiness,
      businessNote: account.businessNote,
      signatoryName: account.signatoryName,
      signatoryTitle: account.signatoryTitle,
      financeContactEmail: account.financeContactEmail,
      referenceCount: refs.length,
      kinds: documents.map((d) => d.kind),
      addressLine1: account.company.addressLine1,
      city: account.company.city,
      state: account.company.state,
      postcode: account.company.postcode,
    },
    requiredDocuments(account.country, Boolean(account.taxId)).map((kind) => ({ kind, label: KYC_LABEL_ALL[kind] })),
  );
}

export type DraftInput = {
  user: { id: string; companyId: string };
  address: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; postcode?: string; billingAddress?: string };
  form: {
    country: string; entityType?: string; tradeName?: string; registrationNumber?: string; incorporatedOn?: string; website?: string;
    yearsInBusiness?: number; employeeCount?: number; annualTurnoverBand?: string; taxId?: string; pan?: string;
    contactName: string; contactEmail: string; contactPhone?: string;
    financeContactName?: string; financeContactEmail?: string; technicalContactName?: string; technicalContactEmail?: string;
    signatoryName?: string; signatoryTitle?: string;
    businessNote?: string; customerSegments?: string; regionsServed?: string; otherBrands?: string;
    currentMicrosoftSeats?: number; expectedMonthlySeats?: number; mpnId?: string; hearAboutUs?: string;
    requestedCredit?: number; requestedPaymentTerms?: string;
    ref1Name?: string; ref1Company?: string; ref1Email?: string; ref1Phone?: string;
    ref2Name?: string; ref2Company?: string; ref2Email?: string; ref2Phone?: string;
  };
};

export async function saveDraft(input: DraftInput): Promise<{ ok: true; status: ResellerStatus } | { ok: false; error: string }> {
  const existing = await prisma.resellerAccount.findUnique({ where: { companyId: input.user.companyId }, select: { id: true, status: true, inviteId: true, decidedAt: true } });
  if (existing && !EDITABLE.includes(existing.status)) return { ok: false, error: "This application can no longer be edited." };
  const f = input.form;
  const india = f.country === "IN";
  const clean = (v?: string) => (v && v.trim() ? v.trim() : null);
  const references = [1, 2]
    .map((n) => ({ name: clean(f[`ref${n}Name` as "ref1Name"]), company: clean(f[`ref${n}Company` as "ref1Company"]), email: clean(f[`ref${n}Email` as "ref1Email"]), phone: clean(f[`ref${n}Phone` as "ref1Phone"]) }))
    .filter((r) => r.name || r.company || r.email);

  // The starting currency and tax treatment follow the country, unless an invitation or a staff decision has already set them.
  const defaults = existing?.inviteId || existing?.decidedAt ? {} : { billingCurrency: suggestedCurrency(f.country), taxMode: suggestedTaxMode(f.country) };
  const details = {
    country: f.country,
    contactName: f.contactName,
    contactEmail: f.contactEmail,
    contactPhone: clean(f.contactPhone),
    entityType: clean(f.entityType),
    tradeName: clean(f.tradeName),
    registrationNumber: clean(f.registrationNumber),
    incorporatedOn: f.incorporatedOn ? new Date(`${f.incorporatedOn}T00:00:00.000Z`) : null,
    website: clean(f.website),
    yearsInBusiness: f.yearsInBusiness ?? null,
    annualTurnoverBand: clean(f.annualTurnoverBand),
    taxIdType: india ? "GSTIN" : "Tax ID",
    taxId: f.taxId ? (india ? f.taxId.toUpperCase() : f.taxId.trim()) : null,
    billingAddress: clean(input.address.billingAddress),
    financeContactName: clean(f.financeContactName),
    financeContactEmail: clean(f.financeContactEmail),
    technicalContactName: clean(f.technicalContactName),
    technicalContactEmail: clean(f.technicalContactEmail),
    signatoryName: clean(f.signatoryName),
    signatoryTitle: clean(f.signatoryTitle),
    businessNote: clean(f.businessNote),
    customerSegments: clean(f.customerSegments),
    regionsServed: clean(f.regionsServed),
    otherBrands: clean(f.otherBrands),
    currentMicrosoftSeats: f.currentMicrosoftSeats ?? null,
    expectedMonthlySeats: f.expectedMonthlySeats ?? null,
    mpnId: clean(f.mpnId),
    hearAboutUs: clean(f.hearAboutUs),
    requestedCreditMinor: f.requestedCredit != null ? Math.round(f.requestedCredit * 100) : null,
    requestedPaymentTerms: clean(f.requestedPaymentTerms),
    ...defaults,
  };
  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: input.user.companyId },
      data: {
        country: countryName(f.country),
        gstin: india && f.taxId ? f.taxId.toUpperCase() : null,
        pan: india && f.pan ? f.pan.toUpperCase() : null,
        addressLine1: input.address.addressLine1 || null,
        addressLine2: input.address.addressLine2 || null,
        city: input.address.city || null,
        state: input.address.state || null,
        postcode: input.address.postcode || null,
        employeeCount: f.employeeCount ?? null,
      },
    });
    if (existing) await tx.resellerAccount.update({ where: { id: existing.id }, data: { ...details, references: references.length ? references : Prisma.JsonNull } });
    else await tx.resellerAccount.create({ data: { companyId: input.user.companyId, applicantUserId: input.user.id, status: "DRAFT", ...details, references: references.length ? references : Prisma.JsonNull } });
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
    data: { status: "APPLIED", submittedAt: new Date(), agreementVersion: "reseller-terms-2026-11", agreementAcceptedAt: new Date(), complianceAcceptedAt: new Date(), infoRequest: null },
  });
  return { ok: true, id: loaded.account.id };
}

/* ───────────────────────── invitations ───────────────────────── */

export async function createInvite(input: { email: string; companyName?: string | null; tierId?: string | null; creditLimitMinor: number; billingCurrency: string; note?: string | null; createdByUserId: string }) {
  const token = generateToken(32);
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 86_400_000);
  const invite = await prisma.resellerInvite.create({
    data: { tokenHash: hashToken(token), email: input.email, companyName: input.companyName || null, tierId: input.tierId || null, creditLimitMinor: input.creditLimitMinor, billingCurrency: input.billingCurrency, note: input.note || null, expiresAt, createdByUserId: input.createdByUserId },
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
      data: { companyId: input.user.companyId, applicantUserId: input.user.id, status: "DRAFT", contactName: input.user.name ?? "", contactEmail: input.user.email, tierId: invite.tierId, creditLimitMinor: invite.creditLimitMinor, billingCurrency: invite.billingCurrency, taxMode: invite.billingCurrency === "INR" ? "INDIAN_GST" : "ZERO_RATED", inviteId: invite.id },
    });
    await tx.resellerInvite.update({ where: { id: invite.id }, data: { usedAt: new Date() } });
  });
  return { ok: true };
}
