import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { addLedgerEntry, decideReseller, saveComplianceCheck, verifyKycDocument } from "@/app/admin/reseller-actions";
import { complianceFor } from "@/lib/reseller/compliance-service";
import { ownersOf } from "@/lib/reseller/onboarding";
import { KYC_LABEL } from "@/lib/reseller/onboarding";
import { formatBytes } from "@/lib/documents";
import { can } from "@/lib/auth/capabilities";
import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { creditSummary, currentRates } from "@/lib/reseller/service";
import { quotableCurrencies } from "@/lib/quote-currency";
import { countryName, isIndia, registrationLabel, taxIdLabel } from "@/lib/reseller/countries";
import { ORDER_STATUS_LABEL } from "@/lib/reseller/status";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller" };

export default async function AdminReseller({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireCapability("resellers.read");
  const { id } = await params;
  const account = await prisma.resellerAccount.findUnique({
    where: { id },
    include: {
      company: true,
      kycDocuments: { orderBy: { createdAt: "asc" } },
      tier: true,
      customers: { where: { deletedAt: null }, orderBy: { name: "asc" } },
      orders: { orderBy: { placedAt: "desc" }, take: 20, include: { customer: { select: { name: true } } } },
      ledger: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });
  if (!account) notFound();
  const docMeta = account.kycDocuments.length ? await prisma.document.findMany({ where: { reference: { in: account.kycDocuments.map((d) => d.documentRef) }, deletedAt: null }, select: { reference: true, filename: true, bytes: true, verifiedAt: true } }) : [];
  const meta = new Map(docMeta.map((d) => [d.reference, d]));
  const compliance = account.status === "DRAFT" ? null : await complianceFor(account.id);
  const acceptances = await prisma.resellerTermsAcceptance.findMany({ where: { accountId: account.id }, orderBy: { acceptedAt: "desc" } });
  const events = await prisma.resellerOnboardingEvent.findMany({ where: { accountId: account.id }, orderBy: { createdAt: "desc" }, take: 40 });
  const [tiers, credit] = await Promise.all([prisma.resellerTier.findMany({ orderBy: { displayOrder: "asc" } }), creditSummary(account)]);
  const mayDecide = can(staff, "resellers.approve");
  const currencies = quotableCurrencies(await currentRates());
  const refs = Array.isArray(account.references) ? (account.references as Array<{ name?: string; company?: string; email?: string; phone?: string }>) : [];
  const row = (label: string, value: React.ReactNode) => (<><dt className="text-ink-500">{label}</dt><dd>{value || "—"}</dd></>);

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

      <section className="max-w-3xl rounded-(--radius-lg) border border-line bg-white p-5">
        <h2 className="text-[17px] font-semibold text-graphite-900">Application details</h2>
        <dl className="mt-3 grid grid-cols-[13rem_1fr] gap-y-1.5 text-[14px]">
          {row("Country", countryName(account.country))}
          {row("Entity type", account.entityType)}
          {row("Trading name", account.tradeName)}
          {row(registrationLabel(account.country), account.registrationNumber)}
          {row("Incorporated", account.incorporatedOn ? formatDate(account.incorporatedOn) : null)}
          {row(taxIdLabel(account.country), account.taxId && <span className="font-mono">{account.taxId}</span>)}
          {isIndia(account.country) ? row("PAN", account.company.pan && <span className="font-mono">{account.company.pan}</span>) : null}
          {row("Registered address", [account.company.addressLine1, account.company.addressLine2, account.company.city, account.company.state, account.company.postcode, account.company.country].filter(Boolean).join(", "))}
          {row("Billing address", account.billingAddress)}
          {row("Website", account.website)}
          {row("Years in business", account.yearsInBusiness)}
          {row("Employees", account.company.employeeCount)}
          {row("Annual turnover", account.annualTurnoverBand)}
          {row("Main contact", `${account.contactName} · ${account.contactEmail}${account.contactPhone ? ` · ${account.contactPhone}` : ""}`)}
          {row("Finance contact", account.financeContactName || account.financeContactEmail ? `${account.financeContactName ?? ""} ${account.financeContactEmail ?? ""}` : null)}
          {row("Technical contact", account.technicalContactName || account.technicalContactEmail ? `${account.technicalContactName ?? ""} ${account.technicalContactEmail ?? ""}` : null)}
          {row("Authorised signatory", account.signatoryName ? `${account.signatoryName}, ${account.signatoryTitle ?? ""}` : null)}
          {row("Customers and segments", account.customerSegments)}
          {row("Regions served", account.regionsServed)}
          {row("Other brands sold", account.otherBrands)}
          {row("Microsoft partner ID", account.mpnId)}
          {row("Current Microsoft seats", account.currentMicrosoftSeats)}
          {row("Expected seats / month", account.expectedMonthlySeats)}
          {row("Heard about us", account.hearAboutUs)}
          {row("Credit requested", account.requestedCreditMinor != null ? formatMoney(account.requestedCreditMinor, account.billingCurrency) : null)}
          {row("Payment terms requested", account.requestedPaymentTerms)}
          {row("Submitted", account.submittedAt ? formatDateTime(account.submittedAt) : "Not submitted")}
          {row("Legal terms accepted", acceptances.length ? <>{acceptances.map((a) => (<span key={a.id} className="block">Version <Link href={`/partner/terms/${encodeURIComponent(a.termsVersion)}`} className="text-accent-700">{a.termsVersion}</Link>, signed {a.signedName}, {a.signedTitle}, {formatDateTime(a.acceptedAt)} · digest <span className="font-mono text-[12px]">{a.bodyDigest.slice(0, 12)}</span></span>))}</> : null)}
          {row("Official email", <>{account.contactEmail} {account.contactEmailVerifiedAt ? <Badge tone="success">Verified {formatDate(account.contactEmailVerifiedAt)}</Badge> : <Badge tone="danger">Not verified</Badge>}</>)}
          {row("Owners (25% or more)", ownersOf(account).map((o) => `${o.name} (${countryName(o.country)}, ${o.percent}%${o.role ? `, ${o.role}` : ""})`).join("; ") || (account.noOwnerOver25 ? "Applicant says nobody owns 25% or more" : null))}
          {row("Politically exposed person", account.pepDeclared == null ? null : account.pepDeclared ? `Yes: ${account.pepDetails ?? ""}` : "No")}
          {row("KYC review due", account.kycReviewDueAt ? formatDate(account.kycReviewDueAt) : null)}
          {row("Sanctions and data declarations", account.complianceAcceptedAt ? formatDate(account.complianceAcceptedAt) : null)}
        </dl>
        <h3 className="mt-5 text-[15px] font-semibold">Trade references</h3>
        <ul className="mt-2 text-[14px]">
          {refs.map((r, i) => <li key={i}>{[r.name, r.company, r.email, r.phone].filter(Boolean).join(" · ")}</li>)}
          {refs.length === 0 ? <li className="text-ink-500">None.</li> : null}
        </ul>
        <h3 className="mt-5 text-[15px] font-semibold">Documents</h3>
        <ul className="mt-2 divide-y divide-line text-[14px]">
          {account.kycDocuments.map((k) => {
            const d = meta.get(k.documentRef);
            if (!d) return null;
            return (
              <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span><a href={`/documents/${k.documentRef}`} className="font-medium text-accent-700">{d.filename}</a> <span className="text-ink-500">· {KYC_LABEL[k.kind]} · {formatBytes(d.bytes)}</span></span>
                {mayDecide ? (
                  <AdminForm action={verifyKycDocument} submitLabel={d.verifiedAt ? "Checked ✓ (undo)" : "Mark as checked"} pendingLabel="Saving…" variant="outline" compact hidden={{ documentRef: k.documentRef, verified: d.verifiedAt ? "no" : "yes" }} />
                ) : (d.verifiedAt ? <Badge tone="success">Checked</Badge> : null)}
              </li>
            );
          })}
          {account.kycDocuments.length === 0 ? <li className="py-2.5 text-ink-500">None uploaded.</li> : null}
        </ul>
      </section>

      {compliance ? (
        <section className="max-w-3xl rounded-(--radius-lg) border border-line bg-white p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[17px] font-semibold text-graphite-900">Compliance</h2>
            <Badge tone={compliance.risk.level === "LOW" ? "success" : compliance.risk.level === "MEDIUM" ? "warning" : "danger"}>Risk: {compliance.risk.level}</Badge>
          </div>
          {compliance.risk.reasons.length > 0 ? (
            <ul className="mt-2 list-disc pl-5 text-[14px] text-ink-700">{compliance.risk.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          ) : <p className="mt-2 text-[14px] text-ink-600">No risk factors found in what the applicant told us.</p>}
          <p className="mt-3 text-[13px] text-ink-500">Nothing here is screened automatically. Names are not checked against sanctions lists, and registries and tax numbers are not looked up: each item below is done by a person and recorded. Approval stays blocked until every item passes.</p>
          {compliance.blockers.length > 0 ? (
            <div role="status" className="mt-3 rounded-(--radius-md) bg-warning-50 px-4 py-3 text-[14px] text-warning-800"><p className="font-semibold">Before this can be approved</p><ul className="mt-1 list-disc pl-5">{compliance.blockers.map((b) => <li key={b}>{b}</li>)}</ul></div>
          ) : <p className="mt-3 rounded-(--radius-md) bg-success-50 px-4 py-3 text-[14px] text-success-700">All compliance checks are complete.</p>}
          <ul className="mt-4 space-y-4">
            {compliance.items.map((item) => {
              const rec = compliance.rows.find((r) => r.key === item.key);
              return (
                <li key={item.key} className="border-t border-line pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[15px] font-medium text-graphite-900">{item.label}</p>
                    <Badge tone={rec?.status === "PASSED" ? "success" : rec?.status === "FAILED" ? "danger" : rec?.status === "NOT_APPLICABLE" ? "neutral" : "warning"}>{(rec?.status ?? "PENDING").replace("_", " ")}</Badge>
                  </div>
                  <p className="mt-1 text-[13px] text-ink-600">{item.help}</p>
                  {rec?.note ? <p className="mt-1 text-[13px] text-ink-700">Recorded: {rec.note}{rec.checkedAt ? ` (${formatDate(rec.checkedAt)})` : ""}</p> : null}
                  {mayDecide ? (
                    <div className="mt-2">
                      <AdminForm action={saveComplianceCheck} submitLabel="Record" pendingLabel="Saving…" variant="outline" compact hidden={{ accountId: account.id, key: item.key }}>
                        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                          <Field label="Outcome" name="status" required><Select name="status" defaultValue={rec?.status ?? "PASSED"}><option value="PASSED">Passed</option><option value="FAILED">Failed</option><option value="NOT_APPLICABLE">Not applicable</option><option value="PENDING">Not done</option></Select></Field>
                          <Field label="What you checked and found" name="note"><Input name="note" defaultValue={rec?.note ?? ""} maxLength={500} /></Field>
                        </div>
                      </AdminForm>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card label="Credit limit" value={formatMoney(credit.limitMinor, account.billingCurrency)} />
        <Card label="Owed" value={formatMoney(credit.usedMinor, account.billingCurrency)} />
        <Card label="Available" value={formatMoney(credit.availableMinor, account.billingCurrency)} />
      </div>

      {mayDecide && account.status !== "DRAFT" ? (
        <section className="max-w-2xl rounded-(--radius-lg) border border-line bg-white p-5">
          <h2 className="text-[17px] font-semibold text-graphite-900">Decision, tier and credit</h2>
          <div className="mt-4 space-y-4">
            {account.status !== "SUSPENDED" ? (
              <AdminForm action={decideReseller} submitLabel={account.status === "APPROVED" ? "Save changes" : "Approve"} pendingLabel="Saving…" hidden={{ accountId: account.id, decision: "APPROVE" }}>
                <Field label="Pricing tier" name="tierId" required>
                  <Select name="tierId" defaultValue={account.tierId ?? ""} required>
                    <option value="" disabled>Choose a tier</option>
                    {tiers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.discountBps / 100}% off)</option>)}
                  </Select>
                </Field>
                <Field label="Billing currency" name="billingCurrency" required hint={account.billingCurrency === "INR" ? "Rupees: Indian GST applies. Another currency: an export, no GST. Fixed once orders exist. Only currencies with a rate set in Settings appear." : "A foreign currency means an export: no Indian GST. Fixed once orders exist."}>
                  <Select name="billingCurrency" defaultValue={account.billingCurrency}>{currencies.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
                </Field>
                <Field label={`Credit limit (in the currency above)`} name="creditLimitRupees" hint="The most this reseller can owe TechZoid at one time."><Input name="creditLimitRupees" type="number" min={0} step="1" defaultValue={account.creditLimitMinor / 100} /></Field>
                <Field label="KYC notes" name="kycNotes" hint="Internal only: what you checked (GST, PAN, partner agreement)."><Textarea name="kycNotes" rows={3} defaultValue={account.kycNotes ?? ""} /></Field>
                <Field label="Note to the reseller" name="decisionNote"><Textarea name="decisionNote" rows={2} /></Field>
              </AdminForm>
            ) : null}
            <div className="flex flex-wrap gap-4 border-t border-line pt-4">
              {account.status === "APPLIED" || account.status === "INFO_REQUESTED" ? (
                <AdminForm action={decideReseller} submitLabel="Ask for more information" pendingLabel="Sending…" variant="outline" compact hidden={{ accountId: account.id, decision: "REQUEST_INFO" }}>
                  <Field label="What should they add or correct? (emailed to them)" name="decisionNote" required><Textarea name="decisionNote" rows={2} required /></Field>
                </AdminForm>
              ) : null}
              {account.status === "APPLIED" || account.status === "INFO_REQUESTED" ? (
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
      {account.status === "DRAFT" ? <p className="text-[14px] text-ink-600">This application is still a draft. It can be decided once the applicant submits it.</p> : null}

      <section className="max-w-3xl">
        <h2 className="text-[17px] font-semibold text-graphite-900">Application history</h2>
        <ul className="mt-2 space-y-1 text-[14px] text-ink-700">
          {events.map((e) => <li key={e.id}><span className="text-ink-500">{formatDateTime(e.createdAt)}</span> · {e.actorKind} · {e.message}</li>)}
          {events.length === 0 ? <li className="text-ink-500">Nothing recorded.</li> : null}
        </ul>
      </section>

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
              <span>{o.customer.name}</span><span className="tabular-nums">{formatMoney(o.totalMinor, o.currency)}</span>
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
              <span className="text-ink-500">{formatDateTime(e.createdAt)}</span><span>{e.note || e.kind}{e.reference ? ` · ${e.reference}` : ""}</span><span className="tabular-nums">{formatMoney(e.amountMinor, account.billingCurrency)}</span>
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
