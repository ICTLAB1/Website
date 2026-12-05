import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select, Textarea, Checkbox } from "@/components/ui/form";
import { COUNTRIES, countryName, taxIdLabel } from "@/lib/reseller/countries";
import { resellerForCompany } from "@/lib/reseller/service";
import { EmptyState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/badge";
import { addResellerCustomer, archiveResellerCustomer, recordCustomerAgreement, updateResellerCustomer } from "@/app/partner/actions";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Customers" };

export default async function PartnerCustomers() {
  const user = await requireUser("/partner/customers");
  const account = await resellerForCompany(user.companyId);
  const home = account?.country ?? "IN";
  const customers = await prisma.resellerCustomer.findMany({
    where: { reseller: { companyId: user.companyId ?? "none" }, deletedAt: null },
    orderBy: { name: "asc" },
    include: { _count: { select: { orders: true } } },
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <section>
        <h2 className="text-[18.5px] font-semibold text-graphite-900">Your customers</h2>
        {customers.length === 0 ? (
          <div className="mt-3"><EmptyState title="No customers yet" description="Add the businesses you resell to. Each one needs a Microsoft tenant domain." /></div>
        ) : (
          <ul className="mt-3 space-y-4">
            {customers.map((customer) => (
              <li key={customer.id} className="rounded-(--radius-lg) border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[16.5px] font-semibold text-graphite-900">{customer.name}</p>
                    <p className="text-[15px] text-ink-500">{customer.tenantDomain} · {countryName(customer.country)}{customer.gstin ? ` · ${taxIdLabel(customer.country)} ${customer.gstin}` : ""}</p>
                  </div>
                  <StatusBadge status={customer.agreementAcceptedAt ? "Agreement recorded" : "Agreement needed"} />
                </div>
                <p className="mt-2 text-[15px] text-ink-600">{customer._count.orders} order{customer._count.orders === 1 ? "" : "s"}</p>
                {customer.agreementAcceptedAt ? (
                  <p className="mt-1 text-[15px] text-ink-500">Accepted by {customer.agreementAcceptedBy} on {formatDate(customer.agreementAcceptedAt)}</p>
                ) : (
                  <div className="mt-4 border-t border-line pt-4">
                    <AdminForm action={recordCustomerAgreement} submitLabel="Record acceptance" pendingLabel="Saving…" variant="outline" compact hidden={{ customerId: customer.id }}>
                      <Field label="Accepted by" name="attestedBy" hint="The person at the customer who accepted the Microsoft Customer Agreement." required>
                        <Input name="attestedBy" required maxLength={120} />
                      </Field>
                      <Checkbox name="confirm" required label="This customer has accepted the Microsoft Customer Agreement." />
                    </AdminForm>
                  </div>
                )}
                <details className="mt-4 border-t border-line pt-3">
                  <summary className="cursor-pointer text-[15px] font-medium text-accent-700">Edit or archive</summary>
                  <div className="mt-3 space-y-4">
                    <AdminForm action={updateResellerCustomer} submitLabel="Save changes" pendingLabel="Saving…" variant="outline" compact hidden={{ customerId: customer.id, tenantDomain: customer.tenantDomain }}>
                      <Field label="Business name" name="name" required><Input name="name" required defaultValue={customer.name} maxLength={160} /></Field>
                      <Field label="Country" name="country" required><Select name="country" defaultValue={customer.country}>{COUNTRIES.filter((c) => c.code !== "OTHER").map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
                      <Field label="Tax ID (GSTIN in India, VAT or tax number elsewhere)" name="gstin"><Input name="gstin" defaultValue={customer.gstin ?? ""} maxLength={40} /></Field>
                      <Field label="Contact name" name="contactName"><Input name="contactName" defaultValue={customer.contactName ?? ""} maxLength={120} /></Field>
                      <Field label="Contact email" name="contactEmail"><Input name="contactEmail" type="email" defaultValue={customer.contactEmail ?? ""} maxLength={200} /></Field>
                      <Field label="Notes" name="notes"><Textarea name="notes" rows={2} defaultValue={customer.notes ?? ""} maxLength={1000} /></Field>
                    </AdminForm>
                    <AdminForm action={archiveResellerCustomer} submitLabel="Archive customer" pendingLabel="Archiving…" variant="danger" compact hidden={{ customerId: customer.id }} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
      <aside className="rounded-(--radius-lg) border border-line bg-white p-5 self-start">
        <h2 className="text-[18.5px] font-semibold text-graphite-900">Add a customer</h2>
        <div className="mt-4">
          <AdminForm action={addResellerCustomer} submitLabel="Add customer" pendingLabel="Adding…">
            <Field label="Business name" name="name" required><Input name="name" required maxLength={160} /></Field>
            <Field label="Microsoft tenant domain" name="tenantDomain" hint="For example contoso.onmicrosoft.com or contoso.in" required><Input name="tenantDomain" required maxLength={253} /></Field>
            <Field label="Country" name="country" required><Select name="country" defaultValue={home}>{COUNTRIES.filter((c) => c.code !== "OTHER").map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
            <Field label="Tax ID (GSTIN in India, VAT or tax number elsewhere)" name="gstin"><Input name="gstin" maxLength={40} /></Field>
            <Field label="Contact name" name="contactName"><Input name="contactName" maxLength={120} /></Field>
            <Field label="Contact email" name="contactEmail"><Input name="contactEmail" type="email" maxLength={200} /></Field>
            <Field label="Notes" name="notes"><Textarea name="notes" rows={2} maxLength={1000} /></Field>
          </AdminForm>
        </div>
      </aside>
    </div>
  );
}
