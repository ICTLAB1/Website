"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EnquiryStatus } from "@prisma/client";

import type { AdminActionState } from "@/lib/admin/types";
import { checkUaeRow, parseDirhams } from "@/lib/admin/uae-price-rows";
import { recordAudit } from "@/lib/audit";
import { requireUaeStaff } from "@/lib/auth/guards";
import { clientIp } from "@/lib/auth/request";
import { invalidate, tags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { uaeEnquiryWhere } from "@/lib/queries/uae-admin";
import { canTransition, RFQ_STATUSES, RFQ_STATUS_LABELS } from "@/lib/rfq";

const MAX_ROWS = 300;

/**
 * Saves the dirham prices typed on one page of the UAE admin's price table.
 *
 * Only the UAE tables are written: `UaePrice` and its history. The rupee catalogue is never read for a
 * figure or changed. A blank price removes the UAE price, which puts the option back to "price on request".
 */
export async function saveUaePrices(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireUaeStaff();

  const ids = [...formData.keys()].filter((key) => key.startsWith("list_")).map((key) => key.slice(5));
  if (ids.length === 0) return { status: "error", message: "There are no prices on this page to save." };
  if (ids.length > MAX_ROWS) return { status: "error", message: `Save at most ${MAX_ROWS} prices at a time.` };

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true, sku: true, product: { select: { slug: true } }, uaePrice: true },
  });
  const byId = new Map(variants.map((variant) => [variant.id, variant]));

  const fieldErrors: Record<string, string[]> = {};
  const changes: Array<{ id: string; sku: string; slug: string; from: number | null; list: number | null; sale: number | null; vat: number }> = [];

  for (const id of ids) {
    const variant = byId.get(id);
    if (!variant) continue;
    const checked = checkUaeRow(
      parseDirhams(String(formData.get(`list_${id}`) ?? "")),
      parseDirhams(String(formData.get(`sale_${id}`) ?? "")),
      String(formData.get(`vat_${id}`) ?? ""),
    );
    if (!checked.ok) {
      fieldErrors[`list_${id}`] = [`${variant.sku}: ${checked.reason}`];
      continue;
    }
    const now = variant.uaePrice;
    const same = (now?.listFils ?? null) === checked.list && (now?.saleFils ?? null) === checked.sale && (now?.vatPercent ?? 5) === checked.vat;
    if (!same) changes.push({ id, sku: variant.sku, slug: variant.product.slug, from: now?.listFils ?? null, list: checked.list, sale: checked.sale, vat: checked.vat });
  }

  if (Object.keys(fieldErrors).length > 0) {
    const first = Object.values(fieldErrors)[0]?.[0] ?? "";
    return { status: "error", message: `Nothing was saved. ${Object.keys(fieldErrors).length} price(s) need correcting; first: ${first}`, fieldErrors };
  }
  if (changes.length === 0) return { status: "success", message: "No prices were changed." };

  await prisma.$transaction(async (tx) => {
    for (const change of changes) {
      if (change.list === null) {
        await tx.uaePrice.deleteMany({ where: { variantId: change.id } });
      } else {
        await tx.uaePrice.upsert({
          where: { variantId: change.id },
          create: { variantId: change.id, listFils: change.list, saleFils: change.sale, vatPercent: change.vat, updatedById: staff.id },
          update: { listFils: change.list, saleFils: change.sale, vatPercent: change.vat, updatedById: staff.id },
        });
      }
      await tx.uaePriceChange.create({
        data: {
          variantId: change.id,
          sku: change.sku,
          fromFils: change.from,
          toFils: change.list ?? 0,
          saleFils: change.sale,
          vatPercent: change.vat,
          changedById: staff.id,
        },
      });
    }
  });

  await recordAudit({
    actorId: staff.id,
    action: "uae_admin.prices_updated",
    entityType: "UaePrice",
    metadata: { count: changes.length, changes: changes.slice(0, 50).map((c) => ({ sku: c.sku, from: c.from, to: c.list, sale: c.sale })) },
    ip: await clientIp(),
  });

  invalidate(tags.catalogue, ...new Set(changes.map((change) => tags.product(change.slug))));
  revalidatePath("/admin/prices");
  return { status: "success", message: `${changes.length} price${changes.length === 1 ? "" : "s"} saved for techzoid.ae.` };
}

const enquiryUpdateSchema = z.object({
  reference: z.string().trim().min(1).max(40),
  status: z.enum(RFQ_STATUSES as [EnquiryStatus, ...EnquiryStatus[]]),
  internalNotes: z.string().max(6000).optional(),
});

/**
 * Moves a UAE enquiry to another status and saves the staff-only notes.
 * Only an enquiry that came from the UAE site can be changed here, and the move is checked with the same
 * rules as the Indian admin (a status cannot jump to one the enquiry has not reached).
 */
export async function updateUaeEnquiry(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireUaeStaff();
  const parsed = enquiryUpdateSchema.safeParse({
    reference: formData.get("reference"),
    status: formData.get("status"),
    internalNotes: formData.get("internalNotes") ?? undefined,
  });
  if (!parsed.success) return { status: "error", message: "That update could not be applied." };

  const current = await prisma.enquiry.findFirst({
    where: uaeEnquiryWhere({ reference: parsed.data.reference }),
    select: { status: true },
  });
  if (!current) return { status: "error", message: "That enquiry no longer exists." };
  if (parsed.data.status !== current.status && !canTransition(current.status, parsed.data.status)) {
    return {
      status: "error",
      message: `A requirement that is ${RFQ_STATUS_LABELS[current.status].toLowerCase()} cannot be moved to ${RFQ_STATUS_LABELS[parsed.data.status].toLowerCase()}.`,
    };
  }

  await prisma.enquiry.update({
    where: { reference: parsed.data.reference },
    data: { status: parsed.data.status, internalNotes: parsed.data.internalNotes?.trim() || null },
  });
  await recordAudit({
    actorId: staff.id,
    action: "uae_admin.enquiry_updated",
    entityType: "Enquiry",
    entityId: parsed.data.reference,
    metadata: { status: parsed.data.status },
    ip: await clientIp(),
  });
  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${parsed.data.reference}`);
  return { status: "success", message: "Enquiry updated." };
}
