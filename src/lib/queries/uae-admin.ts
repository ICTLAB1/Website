import type { EnquiryStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { UAE_CONTACT } from "@/lib/region";
import { UAE_QUOTE_STATUSES } from "@/lib/admin/uae-quote";
import { RFQ_STATUSES } from "@/lib/rfq";

/** What an enquiry from the UAE site carries as its source. Only these enquiries are shown in the UAE admin. */
export const UAE_ENQUIRY_SOURCE = UAE_CONTACT.crmSource;

const PAGE_SIZE = 25;

export function uaeEnquiryWhere(extra: Prisma.EnquiryWhereInput = {}): Prisma.EnquiryWhereInput {
  return { leadSourceLabel: UAE_ENQUIRY_SOURCE, ...extra };
}

export async function listUaeEnquiries(options: { status?: string; q?: string; page?: number } = {}) {
  const page = Math.max(1, options.page ?? 1);
  const status =
    options.status && (RFQ_STATUSES as string[]).includes(options.status) ? (options.status as EnquiryStatus) : undefined;
  const term = options.q?.trim();
  const where = uaeEnquiryWhere({
    ...(status ? { status } : {}),
    ...(term
      ? {
          OR: [
            { reference: { contains: term, mode: "insensitive" } },
            { companyName: { contains: term, mode: "insensitive" } },
            { contactName: { contains: term, mode: "insensitive" } },
            { contactEmail: { contains: term, mode: "insensitive" } },
          ],
        }
      : {}),
  });

  const [items, total] = await Promise.all([
    prisma.enquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        reference: true,
        companyName: true,
        contactName: true,
        contactEmail: true,
        status: true,
        timeline: true,
        userCount: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    }),
    prisma.enquiry.count({ where }),
  ]);
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** One UAE enquiry by reference. An enquiry from any other site reads as not found, even with a valid reference. */
export async function getUaeEnquiry(reference: string) {
  return prisma.enquiry.findFirst({
    where: uaeEnquiryWhere({ reference }),
    include: {
      items: { select: { id: true, productName: true, sku: true, quantity: true, note: true } },
      user: { select: { name: true, email: true } },
      documents: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        select: {
          reference: true,
          kind: true,
          filename: true,
          bytes: true,
          note: true,
          verifiedAt: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      },
    },
  });
}

export async function uaeEnquiryCounts() {
  const rows = await prisma.enquiry.groupBy({ by: ["status"], where: uaeEnquiryWhere(), _count: { _all: true } });
  return Object.fromEntries(rows.map((row) => [row.status, row._count._all])) as Partial<Record<EnquiryStatus, number>>;
}

export async function listUaeCustomers(options: { q?: string; page?: number } = {}) {
  const page = Math.max(1, options.page ?? 1);
  const term = options.q?.trim();
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    role: "CUSTOMER",
    region: "AE",
    ...(term
      ? {
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { email: { contains: term, mode: "insensitive" } },
            { company: { name: { contains: term, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      // The password hash is never selected.
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        lastLoginAt: true,
        company: { select: { name: true } },
        _count: { select: { enquiries: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function listUaeQuotes(options: { status?: string; q?: string; page?: number } = {}) {
  const page = Math.max(1, options.page ?? 1);
  const status = UAE_QUOTE_STATUSES.find((value) => value === options.status);
  const term = options.q?.trim();
  const where: Prisma.UaeQuoteWhereInput = {
    ...(status ? { status } : {}),
    ...(term
      ? {
          OR: [
            { reference: { contains: term, mode: "insensitive" } },
            { companyName: { contains: term, mode: "insensitive" } },
            { customerName: { contains: term, mode: "insensitive" } },
            { customerEmail: { contains: term, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.uaeQuote.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { items: { select: { quantity: true, unitFils: true, discountFils: true, vatPercent: true } } },
    }),
    prisma.uaeQuote.count({ where }),
  ]);
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getUaeQuote(reference: string) {
  return prisma.uaeQuote.findUnique({
    where: { reference },
    include: {
      items: { orderBy: { position: "asc" } },
      enquiry: { select: { reference: true } },
    },
  });
}

export async function listUaeQuotesForEnquiry(enquiryId: string) {
  return prisma.uaeQuote.findMany({
    where: { enquiryId },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { quantity: true, unitFils: true, discountFils: true, vatPercent: true } } },
  });
}
