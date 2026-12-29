"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/lib/admin/types";
import { checkUaeRow, parseDirhams } from "@/lib/admin/uae-price-rows";
import { recordAudit } from "@/lib/audit";
import { requireUaeStaff } from "@/lib/auth/guards";
import { clientIp } from "@/lib/auth/request";
import { invalidate, tags } from "@/lib/cache";
import { prisma } from "@/lib/db";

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
