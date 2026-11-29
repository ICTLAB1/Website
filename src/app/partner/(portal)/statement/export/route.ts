import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { toCsv } from "@/lib/reseller/csv";

export async function GET() {
  const user = await requireUser("/partner/statement");
  const currency = (await prisma.resellerAccount.findUnique({ where: { companyId: user.companyId ?? "none" }, select: { billingCurrency: true } }))?.billingCurrency ?? "INR";
  const entries = await prisma.resellerLedgerEntry.findMany({ where: { reseller: { companyId: user.companyId ?? "none" } }, orderBy: { createdAt: "asc" }, select: { createdAt: true, kind: true, amountMinor: true, reference: true, note: true } });
  let balance = 0;
  const rows: Array<Array<string | number | null>> = [["Date", "Type", "Reference", "Note", "Currency", "Amount", "Balance owed"]];
  for (const e of entries) {
    balance += e.amountMinor;
    rows.push([e.createdAt.toISOString().slice(0, 10), e.kind, e.reference, e.note, currency, (e.amountMinor / 100).toFixed(2), (balance / 100).toFixed(2)]);
  }
  return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="my-statement.csv"', "cache-control": "private, no-store" } });
}
