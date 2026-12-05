import Link from "next/link";

import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/reseller/status";
import { formatDate } from "@/lib/utils";

async function renewalsDue(companyId: string) {
  const until = new Date(Date.now() + 30 * 86_400_000);
  return prisma.resellerOrderLine.count({ where: { order: { reseller: { companyId }, status: "PROVISIONED" }, renewsAt: { not: null, lte: until } } });
}

export default async function PartnerDashboard() {
  const user = await requireUser("/partner");
  const companyId = user.companyId ?? "none";
  const [due, openRequests, attention] = await Promise.all([
    renewalsDue(companyId),
    prisma.resellerChangeRequest.count({ where: { reseller: { companyId }, status: "OPEN" } }),
    prisma.resellerOrder.count({ where: { reseller: { companyId }, status: "NEEDS_ATTENTION" } }),
  ]);
  const [customers, open, recent] = await Promise.all([
    prisma.resellerCustomer.count({ where: { reseller: { companyId: user.companyId ?? "none" }, deletedAt: null } }),
    prisma.resellerOrder.count({ where: { reseller: { companyId: user.companyId ?? "none" }, status: { in: ["PLACED", "SUBMITTED", "NEEDS_ATTENTION"] } } }),
    prisma.resellerOrder.findMany({
      where: { reseller: { companyId: user.companyId ?? "none" } },
      orderBy: { placedAt: "desc" },
      take: 6,
      select: { reference: true, status: true, currency: true, totalMinor: true, placedAt: true, customer: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      {attention > 0 ? (
        <p role="status" className="rounded-(--radius-md) border border-warning-200 bg-warning-50 px-4 py-3 text-[16px] text-warning-800">{attention} order{attention === 1 ? " needs" : "s need"} your attention. <Link href="/partner/orders" className="font-medium underline">Open orders</Link></p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Customers" value={String(customers)} href="/partner/customers" />
        <Stat label="Orders in progress" value={String(open)} href="/partner/orders" />
        <Stat label="Renewals in 30 days" value={String(due)} href="/partner/renewals" />
        <Stat label="Open requests" value={String(openRequests)} href="/partner/orders" />
        <div className="flex items-center justify-center rounded-(--radius-lg) border border-line bg-white p-5">
          <ButtonLink href="/partner/marketplace">Browse the marketplace</ButtonLink>
        </div>
      </div>
      <section>
        <h2 className="text-[18.5px] font-semibold text-graphite-900">Recent orders</h2>
        {recent.length === 0 ? (
          <div className="mt-3"><EmptyState title="No orders yet" description="Add a customer, record their Microsoft agreement, then place your first order." /></div>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-(--radius-lg) border border-line bg-white">
            {recent.map((order) => (
              <li key={order.reference} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[16px]">
                <Link href={`/partner/orders/${order.reference}`} className="font-medium text-graphite-900 hover:text-accent-700">{order.reference}</Link>
                <span className="text-ink-600">{order.customer.name}</span>
                <span className="tabular-nums">{formatMoney(order.totalMinor, order.currency)}</span>
                <span className="text-ink-500">{formatDate(order.placedAt)}</span>
                <StatusBadge status={ORDER_STATUS_LABEL[order.status]} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <Link href={href} className="rounded-(--radius-lg) border border-line bg-white p-5 hover:border-line-strong">
      <p className="text-[15px] text-ink-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-graphite-900">{value}</p>
    </Link>
  );
}
