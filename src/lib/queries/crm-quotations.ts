import { prisma } from "@/lib/db";
import { orgScope, type Scoped } from "@/lib/auth/scope";

/**
 * Quotations mirrored from the CRM (see `lib/crm/quotation-mirror`), read for a
 * customer or for staff.
 *
 * A customer's reads carry `orgScope` in the WHERE clause, never fetch-then-
 * compare, and never a withdrawn quotation: one taken back to draft in the CRM
 * is half-priced and must not be reachable by anybody holding its id.
 */

const listSelect = {
  id: true,
  number: true,
  status: true,
  issuedOn: true,
  validUntil: true,
  subject: true,
  currency: true,
  totalMinor: true,
  crmUpdatedAt: true,
} as const;

/**
 * The totals are stored as 64-bit integers (a large quotation does not fit 32 bits) and handed to pages as
 * plain numbers: rupees in paise stay far below the point where a number loses whole units, and a bigint
 * cannot be passed to a client component or printed by the money formatter.
 */
function numbered<T extends { totalMinor: bigint }>(row: T): Omit<T, "totalMinor"> & { totalMinor: number } {
  return { ...row, totalMinor: Number(row.totalMinor) };
}

export async function listCrmQuotationsForUser(user: Scoped) {
  return (await prisma.crmQuotation.findMany({
    where: { withdrawnAt: null, ...orgScope(user) },
    orderBy: { crmUpdatedAt: "desc" },
    take: 100,
    select: listSelect,
  })).map(numbered);
}

export async function listCrmQuotationsForUserEnquiry(user: Scoped, enquiryReference: string) {
  return (await prisma.crmQuotation.findMany({
    where: { withdrawnAt: null, ...orgScope(user), enquiry: { reference: enquiryReference } },
    orderBy: { crmUpdatedAt: "desc" },
    select: listSelect,
  })).map(numbered);
}

export async function getCrmQuotationForUser(user: Scoped, id: string) {
  const row = await prisma.crmQuotation.findFirst({
    where: { id, withdrawnAt: null, ...orgScope(user) },
  });
  return row ? { ...row, taxableMinor: Number(row.taxableMinor), taxMinor: Number(row.taxMinor), totalMinor: Number(row.totalMinor) } : null;
}

/** For staff: every quotation tied to this enquiry, withdrawn ones included and marked. */
export async function listCrmQuotationsForEnquiry(enquiryId: string) {
  return (await prisma.crmQuotation.findMany({
    where: { enquiryId },
    orderBy: { crmUpdatedAt: "desc" },
    select: { ...listSelect, withdrawnAt: true },
  })).map(numbered);
}
