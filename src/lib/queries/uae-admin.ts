import type { EnquiryStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { UAE_CONTACT, isIndiaOnlyPath } from "@/lib/region";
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

/** How many of a product's options have a UAE price. Read-only: nothing here changes the shared catalogue. */
export function priceCoverage(variants: Array<{ uaePrice: { id: string } | null }>) {
  const priced = variants.filter((variant) => variant.uaePrice).length;
  return { priced, total: variants.length };
}

const LIVE_PRODUCT = { deletedAt: null, status: "ACTIVE" } as const;

export async function listUaeProducts(options: { q?: string; brand?: string; category?: string; page?: number } = {}) {
  const page = Math.max(1, options.page ?? 1);
  const term = options.q?.trim();
  const where: Prisma.ProductWhereInput = {
    ...LIVE_PRODUCT,
    ...(options.brand ? { brand: { slug: options.brand } } : {}),
    ...(options.category ? { category: { slug: options.category } } : {}),
    ...(term
      ? {
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { variants: { some: { sku: { contains: term, mode: "insensitive" }, deletedAt: null } } },
          ],
        }
      : {}),
  };
  const [items, total, brands, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ brand: { name: "asc" } }, { name: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        name: true,
        brand: { select: { name: true } },
        category: { select: { name: true } },
        variants: { where: { deletedAt: null }, select: { uaePrice: { select: { id: true } } } },
      },
    }),
    prisma.product.count({ where }),
    prisma.brand.findMany({ where: { deletedAt: null, products: { some: LIVE_PRODUCT } }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    prisma.category.findMany({ where: { deletedAt: null, products: { some: LIVE_PRODUCT } }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
  ]);
  return { items, total, brands, categories, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getUaeProduct(slug: string) {
  return prisma.product.findFirst({
    where: { slug, ...LIVE_PRODUCT },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      brand: { select: { name: true, slug: true } },
      category: { select: { name: true, slug: true } },
      variants: {
        where: { deletedAt: null },
        orderBy: [{ termMonths: "asc" }, { sku: "asc" }],
        select: {
          id: true,
          sku: true,
          name: true,
          termMonths: true,
          uaePrice: { select: { id: true, listFils: true, saleFils: true, vatPercent: true, updatedAt: true } },
        },
      },
    },
  });
}

export async function listUaeCategories() {
  const categories = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: {
      slug: true,
      name: true,
      parent: { select: { name: true } },
      products: { where: LIVE_PRODUCT, select: { variants: { where: { deletedAt: null }, select: { uaePrice: { select: { id: true } } } } } },
    },
  });
  return categories.map((category) => {
    const variants = category.products.flatMap((product) => product.variants);
    return { slug: category.slug, name: category.name, parent: category.parent?.name ?? null, products: category.products.length, ...priceCoverage(variants) };
  });
}

export async function listUaePosts(options: { q?: string; status?: string } = {}) {
  const term = options.q?.trim();
  return prisma.uaePost.findMany({
    where: {
      deletedAt: null,
      ...(options.status === "DRAFT" || options.status === "PUBLISHED" ? { status: options.status } : {}),
      ...(term
        ? {
            OR: [
              { title: { contains: term, mode: "insensitive" } },
              { slug: { contains: term, mode: "insensitive" } },
              { category: { contains: term, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: { id: true, slug: true, title: true, category: true, status: true, publishedAt: true, updatedAt: true },
  });
}

export async function getUaePost(id: string) {
  return prisma.uaePost.findFirst({ where: { id, deletedAt: null } });
}

/** The shared pages and whether techzoid.ae serves each one. They are edited in the Indian admin. */
export async function listSharedPages() {
  const rows = await prisma.page.findMany({
    where: { deletedAt: null, status: "PUBLISHED" },
    orderBy: { title: "asc" },
    select: { slug: true, title: true, updatedAt: true },
  });
  return rows.map((row) => ({ ...row, onUae: !isIndiaOnlyPath(`/${row.slug}`) }));
}
