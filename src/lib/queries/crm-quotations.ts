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

export function listCrmQuotationsForUser(user: Scoped) {
  return prisma.crmQuotation.findMany({
    where: { withdrawnAt: null, ...orgScope(user) },
    orderBy: { crmUpdatedAt: "desc" },
    take: 100,
    select: listSelect,
  });
}

export function listCrmQuotationsForUserEnquiry(user: Scoped, enquiryReference: string) {
  return prisma.crmQuotation.findMany({
    where: { withdrawnAt: null, ...orgScope(user), enquiry: { reference: enquiryReference } },
    orderBy: { crmUpdatedAt: "desc" },
    select: listSelect,
  });
}

export function getCrmQuotationForUser(user: Scoped, id: string) {
  return prisma.crmQuotation.findFirst({
    where: { id, withdrawnAt: null, ...orgScope(user) },
  });
}

/** For staff: every quotation tied to this enquiry, withdrawn ones included and marked. */
export function listCrmQuotationsForEnquiry(enquiryId: string) {
  return prisma.crmQuotation.findMany({
    where: { enquiryId },
    orderBy: { crmUpdatedAt: "desc" },
    select: { ...listSelect, withdrawnAt: true },
  });
}
