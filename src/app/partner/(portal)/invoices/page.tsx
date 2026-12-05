import Link from "next/link";

import { EmptyState } from "@/components/ui/states";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Invoices" };

/** Invoices TechZoid uploaded for this company's orders. They are raised in TechZoid's accounting system, not generated here. */
export default async function PartnerInvoices() {
  const user = await requireUser("/partner/invoices");
  const invoices = await prisma.resellerInvoice.findMany({
    where: { reseller: { companyId: user.companyId ?? "none" } },
    orderBy: { invoiceDate: "desc" },
    take: 300,
    select: { id: true, number: true, invoiceDate: true, amountMinor: true, note: true, documentRef: true, order: { select: { reference: true, currency: true, customer: { select: { name: true } } } } },
  });
  if (invoices.length === 0) return <EmptyState title="No invoices yet" description="TechZoid uploads each invoice against its order. You will be emailed when one is added." />;
  return (
    <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
      <table className="w-full min-w-[680px] text-left text-[16px]">
        <thead className="border-b border-line text-[13.5px] uppercase tracking-wide text-ink-500"><tr><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3"></th></tr></thead>
        <tbody className="divide-y divide-line">
          {invoices.map((i) => (
            <tr key={i.id}>
              <td className="px-4 py-3 font-medium text-graphite-900">{i.number}</td>
              <td className="px-4 py-3 text-ink-600">{formatDate(i.invoiceDate)}</td>
              <td className="px-4 py-3"><Link href={`/partner/orders/${i.order.reference}`} className="text-accent-700">{i.order.reference}</Link></td>
              <td className="px-4 py-3">{i.order.customer.name}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(i.amountMinor, i.order.currency)}</td>
              <td className="px-4 py-3 text-right"><a href={`/documents/${i.documentRef}`} className="font-medium text-accent-700">Download</a></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
