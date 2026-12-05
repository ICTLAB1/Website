"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/lib/admin/types";
import { adjustMinor, checkRow, parseRupees } from "@/lib/admin/price-rows";
import { recordAudit } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/guards";
import { clientIp } from "@/lib/auth/request";
import { invalidate, tags } from "@/lib/cache";
import { prisma } from "@/lib/db";

/**
 * The bulk price panel's two actions.
 *
 * Every change goes through the same path as the single-variant form: the variant is updated and a `Price`
 * row is appended (so the history shows who changed what and when), an audit entry is written, and the
 * catalogue cache is dropped so the new figure reaches every page that shows it. The client is trusted for
 * nothing but the typed amounts, which are parsed again here.
 */

const MAX_ROWS = 300;

export async function savePrices(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireCapability("catalogue.write");

  const ids = [...formData.keys()].filter((key) => key.startsWith("list_")).map((key) => key.slice(5));
  if (ids.length === 0) return { status: "error", message: "There are no prices on this page to save." };
  if (ids.length > MAX_ROWS) return { status: "error", message: `Save at most ${MAX_ROWS} prices at a time.` };

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: {
      id: true,
      sku: true,
      listPriceMinor: true,
      salePriceMinor: true,
      gstRatePercent: true,
      product: { select: { slug: true } },
    },
  });
  const byId = new Map(variants.map((variant) => [variant.id, variant]));

  const fieldErrors: Record<string, string[]> = {};
  const changes: Array<{ id: string; sku: string; slug: string; list: number; sale: number | null; gst: number; was: number }> = [];

  for (const id of ids) {
    const variant = byId.get(id);
    if (!variant) continue;
    const checked = checkRow(parseRupees(String(formData.get(`list_${id}`) ?? "")), parseRupees(String(formData.get(`sale_${id}`) ?? "")));
    if (!checked.ok) {
      fieldErrors[`list_${id}`] = [`${variant.sku}: ${checked.reason}`];
      continue;
    }
    if (checked.list !== variant.listPriceMinor || checked.sale !== variant.salePriceMinor) {
      changes.push({ id, sku: variant.sku, slug: variant.product.slug, list: checked.list, sale: checked.sale, gst: variant.gstRatePercent, was: variant.listPriceMinor });
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const first = Object.values(fieldErrors)[0]?.[0] ?? "";
    return { status: "error", message: `Nothing was saved. ${Object.keys(fieldErrors).length} price(s) need correcting; first: ${first}`, fieldErrors };
  }
  if (changes.length === 0) return { status: "success", message: "No prices were changed." };

  await prisma.$transaction(async (tx) => {
    for (const change of changes) {
      await tx.productVariant.update({ where: { id: change.id }, data: { listPriceMinor: change.list, salePriceMinor: change.sale } });
      await tx.price.create({
        data: {
          variantId: change.id,
          currency: "INR",
          listPriceMinor: change.list,
          salePriceMinor: change.sale,
          gstRatePercent: change.gst,
          changedById: staff.id,
          note: "Updated in the price panel.",
        },
      });
    }
  });

  await recordAudit({
    actorId: staff.id,
    action: "admin.prices_bulk_updated",
    entityType: "ProductVariant",
    metadata: { count: changes.length, changes: changes.slice(0, 50).map((c) => ({ sku: c.sku, from: c.was, to: c.list, sale: c.sale })) },
    ip: await clientIp(),
  });

  invalidate(tags.catalogue, ...new Set(changes.map((change) => tags.product(change.slug))));
  revalidatePath("/admin/prices");
  return { status: "success", message: `${changes.length} price${changes.length === 1 ? "" : "s"} updated. The website shows them now.` };
}

/** Raises or lowers every priced variant of one brand by a percentage, after an explicit confirmation. */
export async function adjustBrandPrices(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireCapability("catalogue.write");

  const brandSlug = String(formData.get("brand") ?? "").trim();
  const percent = Number(String(formData.get("percent") ?? "").trim());
  if (!brandSlug) return { status: "error", message: "Choose a brand." };
  if (!Number.isFinite(percent) || percent === 0 || percent < -50 || percent > 100) {
    return { status: "error", message: "Enter a percentage between -50 and 100, other than 0." };
  }
  if (formData.get("confirm") !== "yes") return { status: "error", message: "Tick the box to confirm the change." };

  const variants = await prisma.productVariant.findMany({
    where: { deletedAt: null, listPriceMinor: { gt: 0 }, product: { deletedAt: null, brand: { slug: brandSlug } } },
    select: { id: true, sku: true, listPriceMinor: true, salePriceMinor: true, gstRatePercent: true, product: { select: { slug: true } } },
  });
  if (variants.length === 0) return { status: "error", message: "That brand has no priced products." };

  await prisma.$transaction(async (tx) => {
    for (const variant of variants) {
      const list = adjustMinor(variant.listPriceMinor, percent);
      const sale = variant.salePriceMinor ? Math.min(adjustMinor(variant.salePriceMinor, percent), list - 100) : null;
      const validSale = sale !== null && sale > 0 ? sale : null;
      await tx.productVariant.update({ where: { id: variant.id }, data: { listPriceMinor: list, salePriceMinor: validSale } });
      await tx.price.create({
        data: {
          variantId: variant.id,
          currency: "INR",
          listPriceMinor: list,
          salePriceMinor: validSale,
          gstRatePercent: variant.gstRatePercent,
          changedById: staff.id,
          note: `Brand-wide change of ${percent}% in the price panel.`,
        },
      });
    }
  });

  await recordAudit({
    actorId: staff.id,
    action: "admin.brand_prices_adjusted",
    entityType: "Brand",
    metadata: { brand: brandSlug, percent, variants: variants.length },
    ip: await clientIp(),
  });

  invalidate(tags.catalogue, ...new Set(variants.map((variant) => tags.product(variant.product.slug))));
  revalidatePath("/admin/prices");
  return { status: "success", message: `${variants.length} prices changed by ${percent}%. The website shows them now.` };
}
