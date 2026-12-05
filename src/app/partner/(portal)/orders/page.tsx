import Link from "next/link";

import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/reseller/status";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Orders" };

export default async function PartnerOrders() {
  const user = await requireUser("/partner/orders");
  const orders = await prisma.resellerOrder.findMany({
    where: { reseller: { companyId: user.companyId ?? "none" } },
    orderBy: { placedAt: "desc" },
    take: 200,
    select: { reference: true, status: true, currency: true, totalMinor: true, placedAt: true, customer: { select: { name: true } }, _count: { select: { lines: true } } },
  });
  const csv = <p className="mb-3 text-right text-[15px]"><Link prefetch={false} href="/partner/orders/export" className="font-medium text-accent-700">Download as CSV</Link></p>;
  if (orders.length === 0) return <EmptyState title="No orders yet" description="Orders you place from the marketplace appear here, with their progress." />;
  return (
    <>
    {csv}
    <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
      <table className="w-full min-w-[640px] text-left text-[16px]">
        <thead className="border-b border-line text-[13.5px] uppercase tracking-wide text-ink-500">
          <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Placed</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Status</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {orders.map((order) => (
            <tr key={order.reference}>
              <td className="px-4 py-3"><Link href={`/partner/orders/${order.reference}`} className="font-medium text-graphite-900 hover:text-accent-700">{order.reference}</Link></td>
              <td className="px-4 py-3">{order.customer.name}</td>
              <td className="px-4 py-3 text-ink-600">{formatDate(order.placedAt)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(order.totalMinor, order.currency)}</td>
              <td className="px-4 py-3"><StatusBadge status={ORDER_STATUS_LABEL[order.status]} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
