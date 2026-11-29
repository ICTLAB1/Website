import Link from "next/link";
import type { Metadata } from "next";
import type { ResellerOrderStatus } from "@prisma/client";

import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/reseller/status";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller orders" };

const FILTERS: Array<{ key: string; label: string; statuses: ResellerOrderStatus[] | null }> = [
  { key: "open", label: "To do", statuses: ["PLACED", "NEEDS_ATTENTION"] },
  { key: "submitted", label: "With Microsoft", statuses: ["SUBMITTED"] },
  { key: "done", label: "Provisioned", statuses: ["PROVISIONED"] },
  { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED"] },
  { key: "all", label: "All", statuses: null },
];

export default async function AdminResellerOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireCapability("resellers.read");
  const { status } = await searchParams;
  const active = FILTERS.find((f) => f.key === status) ?? FILTERS[0]!;
  const orders = await prisma.resellerOrder.findMany({
    where: active.statuses ? { status: { in: active.statuses } } : {},
    orderBy: { placedAt: "asc" },
    take: 200,
    select: { reference: true, status: true, currency: true, totalMinor: true, placedAt: true, customer: { select: { name: true, tenantDomain: true } }, reseller: { select: { company: { select: { name: true } } } } },
  });
  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <h1 className="text-2xl">Reseller orders</h1>
        <p className="mt-2 text-[14px] text-ink-600">Place each order in Partner Center, then move it along here so the reseller can see progress. Oldest first.</p>
      </header>
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
        <Link href="/admin/reseller-orders/changes" className="font-medium text-accent-700">Change requests</Link>
        <Link href="/admin/reseller-orders/import" className="font-medium text-accent-700">Import distributor results</Link>
        <span className="text-ink-600">Download to-do sheet:</span>
        <Link prefetch={false} href="/admin/reseller-orders/export?channel=INGRAM" className="text-accent-700">Ingram</Link>
        <Link prefetch={false} href="/admin/reseller-orders/export?channel=SAVEX" className="text-accent-700">Savex</Link>
        <Link prefetch={false} href="/admin/reseller-orders/export" className="text-accent-700">All</Link>
      </p>
      <nav aria-label="Filter orders" className="scroll-x"><ul className="flex min-w-max gap-1">
        {FILTERS.map((f) => (
          <li key={f.key}><Link href={`/admin/reseller-orders?status=${f.key}`} aria-current={f.key === active.key ? "page" : undefined} className={f.key === active.key ? "block rounded-(--radius-md) bg-graphite-900 px-3 py-2 text-meta font-medium text-white" : "block rounded-(--radius-md) px-3 py-2 text-meta text-ink-600 hover:bg-surface-muted"}>{f.label}</Link></li>
        ))}
      </ul></nav>
      {orders.length === 0 ? <EmptyState title="Nothing here" description="No orders in this state." /> : (
        <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead className="border-b border-line text-[12px] uppercase tracking-wide text-ink-500"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Reseller</th><th className="px-4 py-3">Customer tenant</th><th className="px-4 py-3">Placed</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Status</th></tr></thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.reference}>
                  <td className="px-4 py-3"><Link href={`/admin/reseller-orders/${o.reference}`} className="font-medium hover:text-accent-700">{o.reference}</Link></td>
                  <td className="px-4 py-3">{o.reseller.company.name}</td>
                  <td className="px-4 py-3 text-ink-600">{o.customer.tenantDomain}</td>
                  <td className="px-4 py-3 text-ink-600">{formatDateTime(o.placedAt)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(o.totalMinor, o.currency)}</td>
                  <td className="px-4 py-3"><StatusBadge status={ORDER_STATUS_LABEL[o.status]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
