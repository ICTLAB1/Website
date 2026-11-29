import Link from "next/link";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { inviteReseller, saveResellerTier } from "@/app/admin/reseller-actions";
import { can } from "@/lib/auth/capabilities";
import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { creditUsedMinor, currentRates } from "@/lib/reseller/service";
import { quotableCurrencies } from "@/lib/quote-currency";
import { countryName } from "@/lib/reseller/countries";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Resellers" };

const TONE = { DRAFT: "outline", INFO_REQUESTED: "warning", APPLIED: "warning", APPROVED: "success", REJECTED: "danger", SUSPENDED: "neutral" } as const;

async function loadAccounts() {
  const rows = await prisma.resellerAccount.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], include: { company: { select: { name: true } }, tier: true } });
  const now = Date.now();
  return rows.map((a) => ({ ...a, kycOverdue: Boolean(a.kycReviewDueAt && a.kycReviewDueAt.getTime() < now) }));
}

export default async function AdminResellers() {
  const staff = await requireCapability("resellers.read");
  const [accounts, tiers] = await Promise.all([
    loadAccounts(),
    prisma.resellerTier.findMany({ orderBy: { displayOrder: "asc" } }),
  ]);
  const currencies = quotableCurrencies(await currentRates());
  const used = new Map(await Promise.all(accounts.map(async (a) => [a.id, await creditUsedMinor(a.id)] as const)));

  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <h1 className="text-2xl">Resellers</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-600">Companies that applied to resell through the partner portal. Open one to approve it, set its tier and credit limit, or record a payment.</p>
      </header>

      {accounts.length === 0 ? (
        <EmptyState title="No applications yet" description="They appear here when a company applies at /partner/apply." />
      ) : (
        <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
          <table className="w-full min-w-[900px] text-left text-[14px]">
            <thead className="border-b border-line text-[12px] uppercase tracking-wide text-ink-500">
              <tr><th className="px-4 py-3">Company</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Risk</th><th className="px-4 py-3">Country</th><th className="px-4 py-3">Tier</th><th className="px-4 py-3 text-right">Credit limit</th><th className="px-4 py-3 text-right">Owed</th><th className="px-4 py-3">Applied</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3"><Link href={`/admin/resellers/${a.id}`} className="font-medium text-graphite-900 hover:text-accent-700">{a.company.name}</Link></td>
                  <td className="px-4 py-3"><Badge tone={TONE[a.status]}>{a.status}</Badge></td>
                  <td className="px-4 py-3">{a.riskLevel ? <Badge tone={a.riskLevel === "LOW" ? "success" : a.riskLevel === "MEDIUM" ? "warning" : "danger"}>{a.riskLevel}</Badge> : "—"}{a.kycOverdue ? <Badge tone="danger" className="ml-1">KYC due</Badge> : null}</td>
                  <td className="px-4 py-3">{countryName(a.country)} <span className="text-ink-500">· {a.billingCurrency}</span></td>
                  <td className="px-4 py-3">{a.tier?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(a.creditLimitMinor, a.billingCurrency)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(used.get(a.id) ?? 0, a.billingCurrency)}</td>
                  <td className="px-4 py-3 text-ink-600">{formatDate(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[14px]"><Link href="/admin/reseller-terms" className="font-medium text-accent-700">Reseller terms and conditions</Link></p>

      {can(staff, "resellers.approve") ? (
        <section className="max-w-xl rounded-(--radius-lg) border border-line bg-white p-5">
          <h2 className="text-[17px] font-semibold text-graphite-900">Invite a reseller</h2>
          <p className="mt-1 text-[13px] text-ink-600">Emails a personal link, valid 14 days. They create an account, complete the application, and arrive with the tier and credit limit you choose here. You still approve it.</p>
          <div className="mt-4">
            <AdminForm action={inviteReseller} submitLabel="Send invitation" pendingLabel="Sending…" compact>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Their email" name="email" required><Input name="email" type="email" required /></Field>
                <Field label="Company name" name="companyName"><Input name="companyName" /></Field>
                <Field label="Starting tier" name="tierId"><Select name="tierId" defaultValue="">{[<option key="" value="">Decide later</option>, ...tiers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.discountBps / 100}% off)</option>)]}</Select></Field>
                <Field label="Billing currency" name="billingCurrency"><Select name="billingCurrency" defaultValue="INR">{currencies.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
                <Field label="Starting credit limit (in that currency)" name="creditLimitRupees"><Input name="creditLimitRupees" type="number" min={0} /></Field>
              </div>
              <Field label="Personal note" name="note"><Input name="note" maxLength={600} /></Field>
            </AdminForm>
          </div>
        </section>
      ) : null}

      <section className="max-w-xl">
        <h2 className="text-[17px] font-semibold text-graphite-900">Pricing tiers</h2>
        <p className="mt-1 text-[13px] text-ink-600">A tier is a discount off the catalogue price. Changing one affects orders placed from then on, never ones already placed.</p>
        <ul className="mt-3 space-y-3">
          {tiers.map((tier) => (
            <li key={tier.id} className="rounded-(--radius-lg) border border-line bg-white p-4">
              {can(staff, "resellers.approve") ? (
                <AdminForm action={saveResellerTier} submitLabel="Save" pendingLabel="Saving…" variant="outline" compact hidden={{ id: tier.id }}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Name" name="name" required><Input name="name" defaultValue={tier.name} required /></Field>
                    <Field label="Discount %" name="discountPercent" required><Input name="discountPercent" type="number" step="0.01" min={0} max={100} defaultValue={tier.discountBps / 100} required /></Field>
                  </div>
                </AdminForm>
              ) : (
                <p className="text-[14px]">{tier.name} · {tier.discountBps / 100}%</p>
              )}
            </li>
          ))}
        </ul>
        {can(staff, "resellers.approve") ? (
          <div className="mt-4 rounded-(--radius-lg) border border-dashed border-line-strong p-4">
            <AdminForm action={saveResellerTier} submitLabel="Add tier" pendingLabel="Adding…" compact>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="New tier name" name="name" required><Input name="name" required /></Field>
                <Field label="Discount %" name="discountPercent" required><Input name="discountPercent" type="number" step="0.01" min={0} max={100} defaultValue={0} required /></Field>
              </div>
            </AdminForm>
          </div>
        ) : null}
      </section>
    </div>
  );
}
