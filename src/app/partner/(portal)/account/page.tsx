import Link from "next/link";

import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input } from "@/components/ui/form";
import { updateResellerContact } from "@/app/partner/actions";
import { canInCompany } from "@/lib/auth/capabilities";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { creditSummary, resellerForCompany } from "@/lib/reseller/service";
import { formatDate } from "@/lib/utils";
import { countryName } from "@/lib/reseller/countries";

export const metadata = { title: "Account" };

const ROLE_NOTE: Record<string, string> = { ADMIN: "Can do everything", PROCUREMENT: "Can order and request changes", FINANCE: "Can order and see invoices", IT: "View only here", VIEWER: "View only" };

export default async function PartnerAccount() {
  const user = await requireUser("/partner/account");
  const account = await resellerForCompany(user.companyId);
  if (!account) return null;
  const [credit, team] = await Promise.all([creditSummary(account), prisma.user.findMany({ where: { companyId: user.companyId! }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true, companyRole: true } })]);
  const mayEdit = canInCompany(user, "people.manage");
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4">
        <h2 className="text-[18.5px] font-semibold text-graphite-900">Your reseller terms</h2>
        <dl className="grid grid-cols-[10rem_1fr] gap-y-1.5 text-[16px]">
          <dt className="text-ink-500">Status</dt><dd>{account.status}</dd>
          <dt className="text-ink-500">Pricing tier</dt><dd>{account.tier ? `${account.tier.name} (${account.tier.discountBps / 100}% off catalogue)` : "—"}</dd>
          <dt className="text-ink-500">Country</dt><dd>{countryName(account.country)}</dd>
          <dt className="text-ink-500">Billing currency</dt><dd>{account.billingCurrency}{account.taxMode === "ZERO_RATED" ? " · no Indian GST (export)" : " · GST applies"}</dd>
          <dt className="text-ink-500">Credit limit</dt><dd className="tabular-nums">{formatMoney(credit.limitMinor, account.billingCurrency)}</dd>
          <dt className="text-ink-500">Outstanding</dt><dd className="tabular-nums">{formatMoney(credit.usedMinor, account.billingCurrency)}</dd>
          <dt className="text-ink-500">Approved</dt><dd>{account.decidedAt ? formatDate(account.decidedAt) : "—"}</dd>
        </dl>
        {mayEdit ? (
          <div className="rounded-(--radius-lg) border border-line bg-white p-5">
            <h3 className="mb-3 text-[16.5px] font-semibold">Contact for order emails</h3>
            <AdminForm action={updateResellerContact} submitLabel="Save contact" pendingLabel="Saving…" compact>
              <Field label="Name" name="contactName" required><Input name="contactName" required defaultValue={account.contactName} /></Field>
              <Field label="Email" name="contactEmail" required><Input name="contactEmail" type="email" required defaultValue={account.contactEmail} /></Field>
              <Field label="Phone" name="contactPhone"><Input name="contactPhone" defaultValue={account.contactPhone ?? ""} /></Field>
            </AdminForm>
          </div>
        ) : null}
      </section>
      <section>
        <h2 className="text-[18.5px] font-semibold text-graphite-900">Your team</h2>
        <p className="mt-1 text-[15px] text-ink-600">Everyone in your company account can open this portal. What they can do follows their company role. Manage roles under <Link href="/account/company" className="text-accent-700">Account, Company</Link>.</p>
        <ul className="mt-3 divide-y divide-line rounded-(--radius-lg) border border-line bg-white text-[16px]">
          {team.map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5"><span>{m.name} <span className="text-ink-500">{m.email}</span></span><span className="text-ink-600">{ROLE_NOTE[m.companyRole]}</span></li>)}
        </ul>
      </section>
    </div>
  );
}
