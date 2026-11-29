import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { orderSheetCsv } from "@/lib/reseller/csv";

/**
 * A sheet of orders still to be placed, for keying into (or uploading to) a
 * distributor's portal. `?channel=INGRAM|SAVEX|PARTNER_CENTER|MANUAL`, or none
 * for every channel. Only orders staff have not yet submitted.
 */
export async function GET(request: Request) {
  await requireCapability("resellers.read");
  const channel = new URL(request.url).searchParams.get("channel");
  const valid = ["MANUAL", "PARTNER_CENTER", "INGRAM", "SAVEX"];
  const orders = await prisma.resellerOrder.findMany({
    where: { status: { in: ["PLACED", "NEEDS_ATTENTION"] }, ...(channel && valid.includes(channel) ? { channel: channel as "MANUAL" } : {}) },
    orderBy: { placedAt: "asc" },
    select: { reference: true, customer: { select: { name: true, tenantDomain: true } }, reseller: { select: { company: { select: { name: true } } } }, lines: { select: { sku: true, productName: true, variantName: true, seats: true, costUnitMinor: true } } },
  });
  const csv = orderSheetCsv(orders.flatMap((o) => o.lines.map((l) => ({ reference: o.reference, reseller: o.reseller.company.name, customer: o.customer.name, tenantDomain: o.customer.tenantDomain, sku: l.sku, product: `${l.productName} - ${l.variantName}`, seats: l.seats, costUnitMinor: l.costUnitMinor }))));
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="reseller-orders-${(channel ?? "all").toLowerCase()}.csv"`, "cache-control": "no-store" } });
}
