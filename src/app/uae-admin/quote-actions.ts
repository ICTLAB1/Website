"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { UaeQuoteStatus } from "@prisma/client";

import { parseDirhams } from "@/lib/admin/uae-price-rows";
import { canMoveUaeQuote, sendProblems, UAE_QUOTE_LABELS, UAE_QUOTE_STATUSES } from "@/lib/admin/uae-quote";
import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { requireUaeStaff } from "@/lib/auth/guards";
import { clientIp } from "@/lib/auth/request";
import { publicReference } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db";
import { uaeEnquiryWhere } from "@/lib/queries/uae-admin";

const MAX_LINES = 100;
const fail = (message: string): AdminActionState => ({ status: "error", message });
const reference = (data: FormData) => String(data.get("reference") ?? "").trim();

function refresh(ref: string) {
  revalidatePath("/admin/quotes");
  revalidatePath(`/admin/quotes/${ref}`);
}

async function audit(actorId: string, action: string, ref: string, metadata?: Record<string, string | number>) {
  await recordAudit({ actorId, action, entityType: "UaeQuote", entityId: ref, metadata, ip: await clientIp() });
}

/** Starts a draft quotation from a UAE enquiry. Each line is priced from the UAE price table, or left at zero for a person to type. */
export async function draftUaeQuote(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireUaeStaff();
  const enquiry = await prisma.enquiry.findFirst({
    where: uaeEnquiryWhere({ reference: reference(formData) }),
    include: { items: true },
  });
  if (!enquiry) return fail("That enquiry no longer exists.");

  const variants = await prisma.productVariant.findMany({
    where: { sku: { in: enquiry.items.map((item) => item.sku) } },
    select: { sku: true, uaePrice: true },
  });
  const priceBySku = new Map(variants.map((variant) => [variant.sku, variant.uaePrice]));

  const ref = publicReference("UQ");
  await prisma.uaeQuote.create({
    data: {
      reference: ref,
      enquiryId: enquiry.id,
      companyName: enquiry.companyName,
      customerName: enquiry.contactName,
      customerEmail: enquiry.contactEmail,
      createdById: staff.id,
      items: {
        create: enquiry.items.slice(0, MAX_LINES).map((item, index) => {
          const price = priceBySku.get(item.sku);
          return {
            position: index,
            sku: item.sku,
            productName: item.productName,
            quantity: Math.max(1, item.quantity),
            unitFils: price ? (price.saleFils ?? price.listFils) : 0,
            vatPercent: price?.vatPercent ?? 5,
          };
        }),
      },
    },
  });
  await audit(staff.id, "uae_admin.quote_drafted", ref, { enquiry: enquiry.reference });
  revalidatePath("/admin/quotes");
  redirect(`/admin/quotes/${ref}`);
}

const termsSchema = z.object({
  validUntil: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
  paymentTerms: z.string().trim().max(500),
  notes: z.string().trim().max(4000),
});

/** Saves the lines (quantity, price, discount, VAT, removal) and the terms of a draft quotation. A sent quotation is locked. */
export async function saveUaeQuote(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireUaeStaff();
  const ref = reference(formData);
  const quote = await prisma.uaeQuote.findUnique({ where: { reference: ref }, include: { items: true } });
  if (!quote) return fail("That quotation no longer exists.");
  if (quote.status !== "DRAFT") return fail("A quotation that has been sent cannot be edited.");

  const terms = termsSchema.safeParse({
    validUntil: formData.get("validUntil") ?? "",
    paymentTerms: formData.get("paymentTerms") ?? "",
    notes: formData.get("notes") ?? "",
  });
  if (!terms.success) return fail("Check the valid-until date and the length of the terms and notes.");

  const updates: Array<{ id: string; quantity: number; unitFils: number; discountFils: number; vatPercent: number }> = [];
  const removals: string[] = [];
  for (const item of quote.items) {
    if (formData.get(`remove_${item.id}`)) {
      removals.push(item.id);
      continue;
    }
    const quantity = Number(formData.get(`qty_${item.id}`));
    const unit = parseDirhams(String(formData.get(`unit_${item.id}`) ?? ""));
    const discount = parseDirhams(String(formData.get(`disc_${item.id}`) ?? ""));
    const vat = Number(String(formData.get(`vat_${item.id}`) ?? "5").trim() || "5");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) return fail(`${item.productName}: quantity must be a whole number from 1.`);
    if (!unit.ok) return fail(`${item.productName}: ${unit.reason}`);
    if (!discount.ok) return fail(`${item.productName}: ${discount.reason}`);
    if (!Number.isInteger(vat) || vat < 0 || vat > 25) return fail(`${item.productName}: VAT must be a whole number from 0 to 25.`);
    updates.push({ id: item.id, quantity, unitFils: unit.minor ?? 0, discountFils: discount.minor ?? 0, vatPercent: vat });
  }

  await prisma.$transaction([
    ...updates.map(({ id, ...data }) => prisma.uaeQuoteItem.update({ where: { id }, data })),
    ...(removals.length ? [prisma.uaeQuoteItem.deleteMany({ where: { id: { in: removals }, quoteId: quote.id } })] : []),
    prisma.uaeQuote.update({
      where: { id: quote.id },
      data: {
        validUntil: terms.data.validUntil ? new Date(`${terms.data.validUntil}T00:00:00.000Z`) : null,
        paymentTerms: terms.data.paymentTerms || null,
        notes: terms.data.notes || null,
      },
    }),
  ]);
  await audit(staff.id, "uae_admin.quote_saved", ref);
  refresh(ref);
  return { status: "success", message: "Quotation saved." };
}

/** Adds a line to a draft: by SKU (priced from the UAE price table if it has one) or as a custom line with a typed name and price. */
export async function addUaeQuoteLine(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireUaeStaff();
  const ref = reference(formData);
  const quote = await prisma.uaeQuote.findUnique({ where: { reference: ref }, include: { _count: { select: { items: true } } } });
  if (!quote) return fail("That quotation no longer exists.");
  if (quote.status !== "DRAFT") return fail("A quotation that has been sent cannot be edited.");
  if (quote._count.items >= MAX_LINES) return fail(`A quotation can have at most ${MAX_LINES} lines.`);

  const sku = String(formData.get("sku") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim().slice(0, 200);
  const quantity = Number(formData.get("quantity") || 1);
  const typed = parseDirhams(String(formData.get("unit") ?? ""));
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) return fail("Quantity must be a whole number from 1.");
  if (!typed.ok) return fail(typed.reason);

  let line: { sku: string; productName: string; unitFils: number; vatPercent: number };
  if (sku) {
    const variant = await prisma.productVariant.findFirst({
      where: { sku, deletedAt: null },
      select: { sku: true, name: true, product: { select: { name: true } }, uaePrice: true },
    });
    if (!variant) return fail("No product option has that SKU.");
    const price = variant.uaePrice;
    line = {
      sku: variant.sku,
      productName: name || `${variant.product.name} — ${variant.name}`,
      unitFils: typed.minor ?? (price ? (price.saleFils ?? price.listFils) : 0),
      vatPercent: price?.vatPercent ?? 5,
    };
  } else {
    if (!name) return fail("Enter a SKU, or a name for a custom line.");
    line = { sku: "CUSTOM", productName: name, unitFils: typed.minor ?? 0, vatPercent: 5 };
  }

  await prisma.uaeQuoteItem.create({ data: { quoteId: quote.id, position: quote._count.items, quantity, ...line } });
  await audit(staff.id, "uae_admin.quote_line_added", ref, { sku: line.sku });
  refresh(ref);
  return { status: "success", message: "Line added." };
}

const statusSchema = z.object({ to: z.enum(UAE_QUOTE_STATUSES as [UaeQuoteStatus, ...UaeQuoteStatus[]]) });

/** Moves a quotation on: draft to sent (only when every line is priced), then accepted, declined or expired. It does not email anyone. */
export async function setUaeQuoteStatus(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireUaeStaff();
  const ref = reference(formData);
  const parsed = statusSchema.safeParse({ to: formData.get("to") });
  if (!parsed.success) return fail("That status is not valid.");
  const quote = await prisma.uaeQuote.findUnique({ where: { reference: ref }, include: { items: true } });
  if (!quote) return fail("That quotation no longer exists.");
  if (!canMoveUaeQuote(quote.status, parsed.data.to)) {
    return fail(`A ${UAE_QUOTE_LABELS[quote.status].toLowerCase()} quotation cannot be marked ${UAE_QUOTE_LABELS[parsed.data.to].toLowerCase()}.`);
  }
  if (parsed.data.to === "SENT") {
    const problems = sendProblems(quote.items);
    if (problems.length) return fail(problems.join(" "));
  }
  await prisma.uaeQuote.update({
    where: { id: quote.id },
    data: { status: parsed.data.to, ...(parsed.data.to === "SENT" ? { sentAt: new Date() } : {}) },
  });
  await audit(staff.id, "uae_admin.quote_status", ref, { status: parsed.data.to });
  refresh(ref);
  return { status: "success", message: `Marked ${UAE_QUOTE_LABELS[parsed.data.to].toLowerCase()}.` };
}
