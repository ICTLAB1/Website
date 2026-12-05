import Link from "next/link";

import { EmptyState } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Renewals" };

async function loadRenewals(companyId: string) {
  const lines = await prisma.resellerOrderLine.findMany({
    where: { order: { reseller: { companyId }, status: "PROVISIONED" }, renewsAt: { not: null } },
    orderBy: { renewsAt: "asc" },
    select: { id: true, productName: true, variantName: true, seats: true, subscriptionRef: true, renewsAt: true, order: { select: { reference: true, customer: { select: { name: true } } } } },
  });
  const now = Date.now();
  return lines.map((line) => ({ ...line, left: Math.ceil((line.renewsAt!.getTime() - now) / 86_400_000) }));
}

export default async function PartnerRenewals() {
  const user = await requireUser("/partner/renewals");
  const lines = await loadRenewals(user.companyId ?? "none");
  if (lines.length === 0) return <EmptyState title="No renewal dates yet" description="Subscriptions appear here once provisioned with a renewal date." />;
  return (
    <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
      <table className="w-full min-w-[720px] text-left text-[16px]">
        <thead className="border-b border-line text-[13.5px] uppercase tracking-wide text-ink-500"><tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Subscription</th><th className="px-4 py-3 text-right">Seats</th><th className="px-4 py-3">Renews</th><th className="px-4 py-3"></th></tr></thead>
        <tbody className="divide-y divide-line">
          {lines.map((l) => {
            const left = l.left;
            return (
              <tr key={l.id}>
                <td className="px-4 py-3">{l.order.customer.name}</td>
                <td className="px-4 py-3"><p>{l.productName}</p><p className="text-[13.5px] text-ink-500">{l.variantName}</p></td>
                <td className="px-4 py-3 text-right tabular-nums">{l.seats}</td>
                <td className="px-4 py-3">{formatDate(l.renewsAt)} {left < 0 ? <Badge tone="danger">Overdue</Badge> : left <= 30 ? <Badge tone="warning">{left} days</Badge> : null}</td>
                <td className="px-4 py-3"><Link href={`/partner/orders/${l.order.reference}`} className="text-accent-700">Manage</Link></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
