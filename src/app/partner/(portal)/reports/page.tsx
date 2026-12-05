import { EmptyState } from "@/components/ui/states";
import { requireUser } from "@/lib/auth/guards";
import { formatMoney } from "@/lib/money";
import { resellerForCompany, salesReport } from "@/lib/reseller/service";

export const metadata = { title: "Reports" };

export default async function PartnerReports() {
  const user = await requireUser("/partner/reports");
  const account = await resellerForCompany(user.companyId);
  if (!account) return null;
  const report = await salesReport(account.id);
  if (report.months.length === 0) return <EmptyState title="No sales yet" description="Your monthly and per-customer sales appear here once you place orders." />;
  const max = Math.max(...report.months.map((m) => m.totalMinor));
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h2 className="text-[18.5px] font-semibold text-graphite-900">Purchases by month</h2>
        <p className="text-[15px] text-ink-500">Excluding tax and cancelled orders, last 12 months.</p>
        <ul className="mt-3 space-y-2">
          {report.months.map((m) => (
            <li key={m.month} className="grid grid-cols-[5rem_1fr_6rem] items-center gap-3 text-[16px]">
              <span className="text-ink-600">{m.month}</span>
              <span className="h-3 rounded-sm bg-ink-100"><span className="block h-3 rounded-sm bg-graphite-900" style={{ width: `${Math.max(2, (m.totalMinor / max) * 100)}%` }} /></span>
              <span className="text-right tabular-nums">{formatMoney(m.totalMinor, account.billingCurrency)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-[18.5px] font-semibold text-graphite-900">By customer</h2>
        <ul className="mt-3 divide-y divide-line rounded-(--radius-lg) border border-line bg-white text-[16px]">
          {report.customers.map((c) => <li key={c.name} className="flex justify-between gap-3 px-4 py-2.5"><span>{c.name} <span className="text-ink-500">· {c.orders} order{c.orders === 1 ? "" : "s"}</span></span><span className="tabular-nums">{formatMoney(c.totalMinor, account.billingCurrency)}</span></li>)}
        </ul>
      </section>
    </div>
  );
}
