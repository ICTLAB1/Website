import Link from "next/link";
import { EmptyState } from "@/components/ui/states";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Statement" };

export default async function PartnerStatement() {
  const user = await requireUser("/partner/statement");
  const currency = (await prisma.resellerAccount.findUnique({ where: { companyId: user.companyId ?? "none" }, select: { billingCurrency: true } }))?.billingCurrency ?? "INR";
  const entries = await prisma.resellerLedgerEntry.findMany({
    where: { reseller: { companyId: user.companyId ?? "none" } },
    orderBy: { createdAt: "asc" },
    select: { id: true, kind: true, amountMinor: true, reference: true, note: true, createdAt: true },
  });
  if (entries.length === 0) return <EmptyState title="Nothing on your statement" description="Orders, payments and adjustments are listed here." />;
  const rows = entries.map((entry, index) => ({
    ...entry,
    balance: entries.slice(0, index + 1).reduce((sum, e) => sum + e.amountMinor, 0),
  }));
  return (
    <>
    <p className="mb-3 text-right text-[15px]"><Link prefetch={false} href="/partner/statement/export" className="font-medium text-accent-700">Download as CSV</Link></p>
    <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
      <table className="w-full min-w-[640px] text-left text-[16px]">
        <thead className="border-b border-line text-[13.5px] uppercase tracking-wide text-ink-500">
          <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Entry</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3 text-right">Balance owed</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {[...rows].reverse().map((row) => (
            <tr key={row.id}>
              <td className="px-4 py-3 text-ink-600">{formatDate(row.createdAt)}</td>
              <td className="px-4 py-3">{row.note || row.kind}</td>
              <td className="px-4 py-3 text-ink-600">{row.reference ?? "—"}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(row.amountMinor, currency)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(row.balance, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
