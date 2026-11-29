import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { toCsv } from "@/lib/reseller/csv";
import { ORDER_STATUS_LABEL } from "@/lib/reseller/status";

/** The signed-in reseller's own orders, one row per line, as CSV. Scoped to their company in the query. */
export async function GET() {
  const user = await requireUser("/partner/orders");
  const orders = await prisma.resellerOrder.findMany({
    where: { reseller: { companyId: user.companyId ?? "none" } },
    orderBy: { placedAt: "desc" },
    take: 5000,
    select: { reference: true, placedAt: true, status: true, currency: true, customerRef: true, customer: { select: { name: true, tenantDomain: true } }, invoices: { select: { number: true } }, lines: { select: { productName: true, variantName: true, sku: true, seats: true, unitMinor: true, lineMinor: true, subscriptionRef: true, renewsAt: true } } },
  });
  const rows: Array<Array<string | number | null>> = [["Order", "Placed", "Status", "Your reference", "Customer", "Tenant domain", "Product", "Plan", "SKU", "Seats", "Currency", "Unit price", "Line total", "Subscription ID", "Renews", "Invoices"]];
  for (const o of orders) for (const l of o.lines) rows.push([o.reference, o.placedAt.toISOString().slice(0, 10), ORDER_STATUS_LABEL[o.status], o.customerRef, o.customer.name, o.customer.tenantDomain, l.productName, l.variantName, l.sku, l.seats, o.currency, (l.unitMinor / 100).toFixed(2), (l.lineMinor / 100).toFixed(2), l.subscriptionRef, l.renewsAt ? l.renewsAt.toISOString().slice(0, 10) : null, o.invoices.map((i) => i.number).join(" ")]);
  return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="my-orders.csv"', "cache-control": "private, no-store" } });
}
