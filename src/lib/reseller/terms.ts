import "server-only";

import { prisma } from "@/lib/db";
import { hashIp } from "@/lib/auth/tokens";
import { digestOf, fillTokens, namesMatch, placeholdersIn } from "@/lib/reseller/terms-text";
import { getSiteConfig } from "@/lib/site-config";

/**
 * The reseller terms and a record of who accepted them.
 *
 * A version is immutable once published, and only one is published at a time. A
 * draft is edited freely but cannot be published while it still contains a
 * [[placeholder]]: those mark what counsel or the business has to decide, and
 * publishing past one would put an unfinished contract in front of applicants.
 */

export async function publishedTerms() {
  return prisma.resellerTerms.findFirst({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } });
}

/** The text as an applicant sees it, with the company details filled in. */
export async function renderedBody(body: string): Promise<string> {
  const config = await getSiteConfig();
  const a = config.address;
  const address = [a?.line1, a?.line2, a?.city, a?.state, a?.postcode, a?.country].filter(Boolean).join(", ");
  return fillTokens(body, { company: config.entityName, address: address || "our registered address" });
}

export type AcceptResult = { ok: true } | { ok: false; error: string };

export async function acceptTerms(input: { accountId: string; userId: string; signedName: string; signedTitle: string; ip: string }): Promise<AcceptResult> {
  const terms = await publishedTerms();
  if (!terms) return { ok: false, error: "The terms are not available yet. Please contact TechZoid." };
  const account = await prisma.resellerAccount.findUnique({ where: { id: input.accountId }, select: { signatoryName: true, status: true } });
  if (!account || !["DRAFT", "INFO_REQUESTED"].includes(account.status)) return { ok: false, error: "This application can no longer be edited." };
  if (!account.signatoryName) return { ok: false, error: "Name your authorised signatory under People and email first." };
  if (!namesMatch(input.signedName, account.signatoryName)) return { ok: false, error: `Type the authorised signatory's full name exactly: ${account.signatoryName}.` };
  if (input.signedTitle.trim().length < 2) return { ok: false, error: "Enter the signatory's title." };
  const shown = await renderedBody(terms.body);
  await prisma.resellerTermsAcceptance.create({
    data: { accountId: input.accountId, termsId: terms.id, termsVersion: terms.version, bodyDigest: digestOf(shown), acceptedByUserId: input.userId, signedName: input.signedName.trim(), signedTitle: input.signedTitle.trim(), ipHash: hashIp(input.ip) },
  });
  return { ok: true };
}

/** The acceptance of the version published right now, if there is one. */
export async function currentAcceptance(accountId: string) {
  const terms = await publishedTerms();
  if (!terms) return { terms: null, acceptance: null };
  const acceptance = await prisma.resellerTermsAcceptance.findFirst({ where: { accountId, termsId: terms.id }, orderBy: { acceptedAt: "desc" } });
  return { terms, acceptance };
}

export async function publish(input: { id: string; userId: string }): Promise<AcceptResult> {
  const draft = await prisma.resellerTerms.findUnique({ where: { id: input.id } });
  if (!draft) return { ok: false, error: "That version no longer exists." };
  if (draft.status !== "DRAFT") return { ok: false, error: "Only a draft can be published." };
  const left = placeholdersIn(draft.body);
  if (left.length > 0) return { ok: false, error: `Fill in every [[placeholder]] first. Still open: ${left.join("; ")}.` };
  await prisma.$transaction([
    prisma.resellerTerms.updateMany({ where: { status: "PUBLISHED" }, data: { status: "RETIRED" } }),
    prisma.resellerTerms.update({ where: { id: draft.id }, data: { status: "PUBLISHED", publishedAt: new Date(), publishedByUserId: input.userId } }),
  ]);
  return { ok: true };
}
