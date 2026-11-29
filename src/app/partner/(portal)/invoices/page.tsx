import Link from "next/link";

import { EmptyState } from "@/components/ui/states";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Invoices" };

export default async function PartnerInvoices() {
  const user = await requireUser("/partner/invoices");
  const invoices = await prisma.resellerInvoice.findMany({
    where: { reseller: { companyId: user.companyId ?? "none" } },
    orderBy: { issuedAt: "desc" },
    take: 200,
    select: { number: true, issuedAt: true, totalMinor: true, order: { select: { reference: true, customer: { select: { name: true } } } } },
  });
  if (invoices.length === 0) return <EmptyState title="No invoices yet" description="An invoice is issued when an order is provisioned." />;
  return (
    <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <thead className="border-b border-line text-[12px] uppercase tracking-wide text-ink-500"><tr><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3 text-right">Total</th></tr></thead>
        <tbody className="divide-y divide-line">
          {invoices.map((i) => (
            <tr key={i.number}>
              <td className="px-4 py-3"><Link href={`/partner/invoices/${encodeURIComponent(i.number)}`} className="font-medium text-graphite-900 hover:text-accent-700">{i.number}</Link></td>
              <td className="px-4 py-3 text-ink-600">{formatDate(i.issuedAt)}</td>
              <td className="px-4 py-3">{i.order.reference}</td>
              <td className="px-4 py-3">{i.order.customer.name}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(i.totalMinor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
