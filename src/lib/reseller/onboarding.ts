import "server-only";

import { Prisma, type ResellerKycKind, type ResellerStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { MAX_DOCUMENT_BYTES, storeDocument } from "@/lib/documents";
import { DECLARATIONS, DECLARATIONS_VERSION, onboardingGaps } from "@/lib/reseller/validation";
import { currentAcceptance } from "@/lib/reseller/terms";
import { COUNTRIES, countryName, isIndia, KYC_LABEL_ALL, requiredDocuments, suggestedCurrency, suggestedTaxMode } from "@/lib/reseller/countries";
import { assessRisk, isBlockedCountry, type Owner, type Risk } from "@/lib/reseller/compliance";
import { officialEmailVerdict } from "@/lib/reseller/email-policy";
import { checkTaxId } from "@/lib/reseller/tax-id";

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
  const { terms, acceptance } = await currentAcceptance(account.id);
  return { account, termsInfo: { published: terms, accepted: acceptance }, documents: account.kycDocuments.flatMap((k) => (byRef.has(k.documentRef) ? [{ ...k, ...byRef.get(k.documentRef)! }] : [])) };
}

type Loaded = NonNullable<Awaited<ReturnType<typeof loadOnboarding>>>;

export function ownersOf(account: { owners: unknown }): Owner[] {
  return Array.isArray(account.owners) ? (account.owners as Owner[]).filter((o) => o && o.name) : [];
}

export function referencesOf(account: { references: unknown }): Array<{ name?: string; company?: string; email?: string; phone?: string }> {
  return Array.isArray(account.references) ? (account.references as Array<{ name?: string; company?: string; email?: string; phone?: string }>) : [];
}

export function gapsFor(loaded: Loaded): string[] {
  const { account, documents } = loaded;
  const refs = referencesOf(account).filter((r) => r?.name && r?.email);
  const gaps = onboardingGaps(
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
  if (!account.contactEmailVerifiedAt || account.contactEmailVerified?.toLowerCase() !== account.contactEmail.toLowerCase()) gaps.push("official email verified with a code");
  if (ownersOf(account).length === 0 && !account.noOwnerOver25) gaps.push("beneficial owners (or a statement that none owns 25% or more)");
  if (account.pepDeclared == null) gaps.push("the politically-exposed-person question");
  if (!loaded.termsInfo.published) gaps.push("the legal terms (they are not published yet: please contact TechZoid)");
  else if (!loaded.termsInfo.accepted) gaps.push("acceptance of the legal terms");
  return gaps;
}

export function riskOf(account: Loaded["account"]): Risk {
  return assessRisk({
    country: account.country,
    entityType: account.entityType,
    website: account.website,
    contactEmail: account.contactEmail,
    yearsInBusiness: account.yearsInBusiness,
    billingCurrency: account.billingCurrency,
    requestedCreditMinor: account.requestedCreditMinor,
    owners: ownersOf(account),
    noOwnerOver25: account.noOwnerOver25,
    pepDeclared: account.pepDeclared,
    mpnId: account.mpnId,
  });
}

export async function logEvent(accountId: string, kind: string, message: string, actor: { kind: "applicant" | "staff" | "system"; userId?: string | null } = { kind: "applicant" }) {
  await prisma.resellerOnboardingEvent.create({ data: { accountId, kind, message, actorKind: actor.kind, actorUserId: actor.userId ?? null } });
}

/** Creates the draft for a country, or changes the country of an open one. Refuses countries whose applications cannot be accepted. */
export async function startOrSetCountry(input: { user: { id: string; name: string | null; email: string; companyId: string }; country: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!COUNTRIES.some((c) => c.code === input.country)) return { ok: false, error: "Choose your country." };
  if (isBlockedCountry(input.country)) return { ok: false, error: "We are not able to accept reseller applications from this country." };
  const existing = await prisma.resellerAccount.findUnique({ where: { companyId: input.user.companyId }, select: { id: true, status: true, inviteId: true, decidedAt: true } });
  if (existing && !EDITABLE.includes(existing.status)) return { ok: false, error: "This application can no longer be edited." };
  const defaults = existing?.inviteId || existing?.decidedAt ? {} : { billingCurrency: suggestedCurrency(input.country), taxMode: suggestedTaxMode(input.country) };
  if (existing) await prisma.resellerAccount.update({ where: { id: existing.id }, data: { country: input.country, ...defaults } });
  else {
    const created = await prisma.resellerAccount.create({ data: { companyId: input.user.companyId, applicantUserId: input.user.id, status: "DRAFT", country: input.country, contactName: input.user.name ?? "", contactEmail: input.user.email, ...defaults }, select: { id: true } });
    await logEvent(created.id, "started", `Application started for ${countryName(input.country)}.`);
  }
  await prisma.company.update({ where: { id: input.user.companyId }, data: { country: countryName(input.country) } });
  return { ok: true };
}

const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export type StepResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Saves one step of the application.
 *
 * Each step writes only its own fields, so leaving a step half-finished never
 * damages another. Rules that need more than the field itself (a tax number's
 * format depends on the country, an email's verification depends on which
 * address it was proven for) are applied here, on the server.
 */
export async function saveStep(input: { companyId: string; step: string; data: Record<string, unknown>; address?: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; postcode?: string; billingAddress?: string } }): Promise<StepResult> {
  const account = await prisma.resellerAccount.findUnique({ where: { companyId: input.companyId }, include: { company: true } });
  if (!account) return { ok: false, error: "Start your application first." };
  if (!EDITABLE.includes(account.status)) return { ok: false, error: "This application can no longer be edited." };
  const d = input.data as Record<string, string | number | undefined>;
  const text = (k: string) => clean(d[k]);
  const num = (k: string) => (typeof d[k] === "number" ? (d[k] as number) : null);

  switch (input.step) {
    case "business": {
      const india = isIndia(account.country);
      const taxId = text("taxId");
      if (taxId) {
        const check = checkTaxId(account.country, taxId);
        if (!check.ok) return { ok: false, error: check.error, fieldErrors: { taxId: [check.error] } };
      }
      const pan = text("pan");
      if (india && pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(pan)) return { ok: false, error: "Enter a valid 10-character PAN.", fieldErrors: { pan: ["Enter a valid 10-character PAN."] } };
      const incorporated = text("incorporatedOn");
      await prisma.$transaction([
        prisma.resellerAccount.update({
          where: { id: account.id },
          data: {
            entityType: text("entityType"), tradeName: text("tradeName"), registrationNumber: text("registrationNumber"),
            incorporatedOn: incorporated ? new Date(`${incorporated}T00:00:00.000Z`) : null,
            taxIdType: india ? "GSTIN" : "Tax ID", taxId: taxId ? (india ? taxId.toUpperCase() : taxId) : null,
            yearsInBusiness: num("yearsInBusiness"), annualTurnoverBand: text("annualTurnoverBand"), website: text("website"),
          },
        }),
        prisma.company.update({ where: { id: input.companyId }, data: { gstin: india && taxId ? taxId.toUpperCase() : null, pan: india && pan ? pan.toUpperCase() : null, employeeCount: num("employeeCount") } }),
      ]);
      return { ok: true };
    }
    case "addresses": {
      const a = input.address ?? {};
      await prisma.$transaction([
        prisma.company.update({ where: { id: input.companyId }, data: { addressLine1: clean(a.addressLine1), addressLine2: clean(a.addressLine2), city: clean(a.city), state: clean(a.state), postcode: clean(a.postcode) } }),
        prisma.resellerAccount.update({ where: { id: account.id }, data: { billingAddress: clean(a.billingAddress) } }),
      ]);
      return { ok: true };
    }
    case "people": {
      const email = text("contactEmail");
      const name = text("contactName");
      if (!name) return { ok: false, error: "Enter the main contact's name.", fieldErrors: { contactName: ["Required."] } };
      if (!email) return { ok: false, error: "Enter the official email address.", fieldErrors: { contactEmail: ["Required."] } };
      for (const key of ["contactEmail", "financeContactEmail", "technicalContactEmail"]) {
        const value = text(key);
        if (!value) continue;
        const verdict = officialEmailVerdict(value);
        if (!verdict.ok) return { ok: false, error: verdict.error, fieldErrors: { [key]: [verdict.error] } };
      }
      const changed = email.toLowerCase() !== account.contactEmail.toLowerCase();
      await prisma.resellerAccount.update({
        where: { id: account.id },
        data: {
          contactName: name, contactEmail: email.toLowerCase(), contactPhone: text("contactPhone"),
          financeContactName: text("financeContactName"), financeContactEmail: text("financeContactEmail")?.toLowerCase() ?? null,
          technicalContactName: text("technicalContactName"), technicalContactEmail: text("technicalContactEmail")?.toLowerCase() ?? null,
          signatoryName: text("signatoryName"), signatoryTitle: text("signatoryTitle"),
          // A code proves one address. Changing it takes the proof with it.
          ...(changed ? { contactEmailVerifiedAt: null, contactEmailVerified: null } : {}),
        },
      });
      if (changed && account.contactEmailVerifiedAt) await logEvent(account.id, "email_changed", "The official email was changed, so it must be verified again.");
      return { ok: true };
    }
    case "profile": {
      await prisma.resellerAccount.update({
        where: { id: account.id },
        data: {
          businessNote: text("businessNote"), customerSegments: text("customerSegments"), regionsServed: text("regionsServed"), otherBrands: text("otherBrands"),
          mpnId: text("mpnId"), currentMicrosoftSeats: num("currentMicrosoftSeats"), expectedMonthlySeats: num("expectedMonthlySeats"), hearAboutUs: text("hearAboutUs"),
        },
      });
      return { ok: true };
    }
    case "credit": {
      const references = [1, 2].map((n) => ({ name: text(`ref${n}Name`), company: text(`ref${n}Company`), email: text(`ref${n}Email`), phone: text(`ref${n}Phone`) })).filter((r) => r.name || r.company || r.email);
      const credit = typeof d.requestedCredit === "number" ? d.requestedCredit : null;
      await prisma.resellerAccount.update({
        where: { id: account.id },
        data: { requestedCreditMinor: credit != null ? Math.round(credit * 100) : null, requestedPaymentTerms: text("requestedPaymentTerms"), references: references.length ? references : Prisma.JsonNull },
      });
      return { ok: true };
    }
    default:
      return { ok: false, error: "Unknown step." };
  }
}

export async function saveOwnership(input: { companyId: string; owners: Owner[]; noOwnerOver25: boolean; pepDeclared: boolean; pepDetails?: string | null }): Promise<StepResult> {
  const account = await prisma.resellerAccount.findUnique({ where: { companyId: input.companyId }, select: { id: true, status: true } });
  if (!account) return { ok: false, error: "Start your application first." };
  if (!EDITABLE.includes(account.status)) return { ok: false, error: "This application can no longer be edited." };
  if (input.owners.length === 0 && !input.noOwnerOver25) return { ok: false, error: "List the people who own or control 25% or more, or say that nobody does." };
  const total = input.owners.reduce((sum, o) => sum + o.percent, 0);
  if (total > 100) return { ok: false, error: "The ownership shares add up to more than 100%." };
  if (input.pepDeclared && !input.pepDetails?.trim()) return { ok: false, error: "Tell us who the politically exposed person is and their position." };
  await prisma.resellerAccount.update({
    where: { id: account.id },
    data: { owners: input.owners.length ? input.owners : Prisma.JsonNull, noOwnerOver25: input.noOwnerOver25, pepDeclared: input.pepDeclared, pepDetails: input.pepDeclared ? input.pepDetails!.trim() : null },
  });
  return { ok: true };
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

export async function submitApplication(input: { companyId: string; accepted: string[] }): Promise<{ ok: true; id: string; risk: Risk } | { ok: false; error: string; gaps?: string[] }> {
  const loaded = await loadOnboarding(input.companyId);
  if (!loaded) return { ok: false, error: "Start your application first." };
  if (!EDITABLE.includes(loaded.account.status)) return { ok: false, error: "This application has already been submitted." };
  if (isBlockedCountry(loaded.account.country)) return { ok: false, error: "We are not able to accept reseller applications from this country." };
  const gaps = gapsFor(loaded);
  if (gaps.length > 0) return { ok: false, error: `Before you submit, please add: ${gaps.join(", ")}.`, gaps };
  const missing = DECLARATIONS.filter((d) => !input.accepted.includes(d.key));
  if (missing.length > 0) return { ok: false, error: "Please accept every declaration to submit." };
  const risk = riskOf(loaded.account);
  const now = new Date();
  await prisma.resellerAccount.update({
    where: { id: loaded.account.id },
    data: {
      status: "APPLIED", submittedAt: now, agreementVersion: loaded.termsInfo.accepted?.termsVersion ?? null, agreementAcceptedAt: loaded.termsInfo.accepted?.acceptedAt ?? now, complianceAcceptedAt: now, infoRequest: null,
      declarations: { version: DECLARATIONS_VERSION, acceptedAt: now.toISOString(), accepted: DECLARATIONS.map((d) => d.key) },
      riskLevel: risk.level, riskReasons: risk.reasons,
    },
  });
  await logEvent(loaded.account.id, "submitted", `Application submitted. Risk rating: ${risk.level}.`);
  return { ok: true, id: loaded.account.id, risk };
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
