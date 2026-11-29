import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { addLedgerEntry, decideReseller } from "@/app/admin/reseller-actions";
import { can } from "@/lib/auth/capabilities";
import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { creditSummary } from "@/lib/reseller/service";
import { ORDER_STATUS_LABEL } from "@/lib/reseller/status";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller" };

export default async function AdminReseller({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireCapability("resellers.read");
  const { id } = await params;
  const account = await prisma.resellerAccount.findUnique({
    where: { id },
    include: {
      company: { select: { name: true, gstin: true } },
      tier: true,
      customers: { where: { deletedAt: null }, orderBy: { name: "asc" } },
      orders: { orderBy: { placedAt: "desc" }, take: 20, include: { customer: { select: { name: true } } } },
      ledger: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });
  if (!account) notFound();
  const [tiers, credit] = await Promise.all([prisma.resellerTier.findMany({ orderBy: { displayOrder: "asc" } }), creditSummary(account)]);
  const mayDecide = can(staff, "resellers.approve");

  return (
    <div className="space-y-8">
      <header>
        <p className="text-meta"><Link href="/admin/resellers" className="text-accent-700">Resellers</Link></p>
        <h1 className="mt-1 text-2xl">{account.company.name}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-ink-600">
          <Badge tone={account.status === "APPROVED" ? "success" : account.status === "APPLIED" ? "warning" : "neutral"}>{account.status}</Badge>
          {account.contactName} · {account.contactEmail}{account.contactPhone ? ` · ${account.contactPhone}` : ""} · applied {formatDate(account.createdAt)}
        </p>
        {account.businessNote ? <p className="mt-3 max-w-2xl whitespace-pre-line text-[14px] text-ink-700">{account.businessNote}</p> : null}
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card label="Credit limit" value={formatMoney(credit.limitMinor)} />
        <Card label="Owed" value={formatMoney(credit.usedMinor)} />
        <Card label="Available" value={formatMoney(credit.availableMinor)} />
      </div>

      {mayDecide ? (
        <section className="max-w-2xl rounded-(--radius-lg) border border-line bg-white p-5">
          <h2 className="text-[17px] font-semibold text-graphite-900">Decision, tier and credit</h2>
          <div className="mt-4 space-y-4">
            <AdminForm action={decideReseller} submitLabel={account.status === "APPROVED" ? "Save changes" : "Approve"} pendingLabel="Saving…" hidden={{ accountId: account.id, decision: "APPROVE" }}>
              <Field label="Pricing tier" name="tierId" required>
                <Select name="tierId" defaultValue={account.tierId ?? ""} required>
                  <option value="" disabled>Choose a tier</option>
                  {tiers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.discountBps / 100}% off)</option>)}
                </Select>
              </Field>
              <Field label="Credit limit (₹)" name="creditLimitRupees" hint="The most this reseller can owe TechZoid at one time."><Input name="creditLimitRupees" type="number" min={0} step="1" defaultValue={account.creditLimitMinor / 100} /></Field>
              <Field label="KYC notes" name="kycNotes" hint="Internal only: what you checked (GST, PAN, partner agreement)."><Textarea name="kycNotes" rows={3} defaultValue={account.kycNotes ?? ""} /></Field>
              <Field label="Note to the reseller" name="decisionNote"><Textarea name="decisionNote" rows={2} /></Field>
            </AdminForm>
            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              {account.status !== "REJECTED" && account.status !== "APPROVED" && account.status !== "SUSPENDED" ? (
                <AdminForm action={decideReseller} submitLabel="Reject" pendingLabel="Saving…" variant="danger" compact hidden={{ accountId: account.id, decision: "REJECT" }}>
                  <Field label="Reason (shown to the reseller)" name="decisionNote"><Input name="decisionNote" /></Field>
                </AdminForm>
              ) : null}
              {account.status === "APPROVED" ? (
                <AdminForm action={decideReseller} submitLabel="Suspend" pendingLabel="Saving…" variant="danger" compact hidden={{ accountId: account.id, decision: "SUSPEND" }}>
                  <Field label="Reason" name="decisionNote"><Input name="decisionNote" /></Field>
                </AdminForm>
              ) : null}
              {account.status === "SUSPENDED" ? (
                <AdminForm action={decideReseller} submitLabel="Reinstate" pendingLabel="Saving…" variant="outline" compact hidden={{ accountId: account.id, decision: "REINSTATE" }} />
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="text-[17px] font-semibold text-graphite-900">Customers ({account.customers.length})</h2>
        <ul className="mt-2 text-[14px] text-ink-700">
          {account.customers.map((c) => <li key={c.id}>{c.name} · {c.tenantDomain} · {c.agreementAcceptedAt ? `agreement ${formatDate(c.agreementAcceptedAt)}` : "no agreement yet"}</li>)}
          {account.customers.length === 0 ? <li className="text-ink-500">None yet.</li> : null}
        </ul>
      </section>

      <section>
        <h2 className="text-[17px] font-semibold text-graphite-900">Orders</h2>
        <ul className="mt-2 divide-y divide-line rounded-(--radius-lg) border border-line bg-white text-[14px]">
          {account.orders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <Link href={`/admin/reseller-orders/${o.reference}`} className="font-medium hover:text-accent-700">{o.reference}</Link>
              <span>{o.customer.name}</span><span className="tabular-nums">{formatMoney(o.totalMinor)}</span>
              <StatusBadge status={ORDER_STATUS_LABEL[o.status]} />
            </li>
          ))}
          {account.orders.length === 0 ? <li className="px-4 py-3 text-ink-500">No orders yet.</li> : null}
        </ul>
      </section>

      <section className="max-w-2xl">
        <h2 className="text-[17px] font-semibold text-graphite-900">Ledger</h2>
        <ul className="mt-2 divide-y divide-line rounded-(--radius-lg) border border-line bg-white text-[14px]">
          {account.ledger.map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-3 px-4 py-2.5">
              <span className="text-ink-500">{formatDateTime(e.createdAt)}</span><span>{e.note || e.kind}{e.reference ? ` · ${e.reference}` : ""}</span><span className="tabular-nums">{formatMoney(e.amountMinor)}</span>
            </li>
          ))}
          {account.ledger.length === 0 ? <li className="px-4 py-3 text-ink-500">No entries yet.</li> : null}
        </ul>
        {mayDecide ? (
          <div className="mt-4 rounded-(--radius-lg) border border-dashed border-line-strong p-4">
            <AdminForm action={addLedgerEntry} submitLabel="Record entry" pendingLabel="Saving…" compact hidden={{ accountId: account.id }}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Type" name="kind"><Select name="kind" defaultValue="PAYMENT"><option value="PAYMENT">Payment received</option><option value="ADJUSTMENT">Adjustment (+ owed / − credit)</option></Select></Field>
                <Field label="Amount (₹)" name="amountRupees" required><Input name="amountRupees" type="number" step="0.01" required /></Field>
                <Field label="Reference" name="reference"><Input name="reference" maxLength={80} /></Field>
                <Field label="Note" name="note" required><Input name="note" required maxLength={500} /></Field>
              </div>
            </AdminForm>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-(--radius-lg) border border-line bg-white p-5">
      <p className="text-[13px] text-ink-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-graphite-900">{value}</p>
    </div>
  );
}
