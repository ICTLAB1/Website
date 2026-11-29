import type { Metadata } from "next";
import Link from "next/link";

import { AdminForm } from "@/components/admin/admin-form";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { removeKycDocument, saveOnboarding, startOnboarding, submitOnboarding, uploadKycDocument } from "@/app/partner/actions";
import { requireUser } from "@/lib/auth/guards";
import { formatBytes } from "@/lib/documents";
import { COUNTRIES, ENTITY_TYPES, HEARD_FROM, isIndia, KYC_LABEL_ALL, offeredDocuments, PAYMENT_TERMS, registrationLabel, requiredDocuments, taxIdLabel, TURNOVER_BANDS } from "@/lib/reseller/countries";
import { EDITABLE, gapsFor, loadOnboarding } from "@/lib/reseller/onboarding";
import { dateInputValue, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller application", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STEP = "rounded-(--radius-lg) border border-line bg-white p-6";
const GRID = "grid gap-4 sm:grid-cols-2";

export default async function OnboardingPage() {
  const user = await requireUser("/partner/onboarding");
  if (!user.companyId) {
    return (
      <Shell>
        <div className={STEP}>
          <h2 className="text-[17px] font-semibold">Add your company first</h2>
          <p className="mt-2 text-[14px] text-ink-600">An application is made on behalf of a company. Add yours to your account, then come back here.</p>
          <div className="mt-4"><ButtonLink href="/account/company">Add your company</ButtonLink></div>
        </div>
      </Shell>
    );
  }
  const loaded = await loadOnboarding(user.companyId);
  const account = loaded?.account;
  const company = account?.company;
  const editable = !account || EDITABLE.includes(account.status);

  if (account && !editable) {
    return (
      <Shell>
        <div className={STEP}>
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-[17px] font-semibold">Your application</h2><Badge tone={account.status === "APPROVED" ? "success" : account.status === "REJECTED" ? "danger" : "warning"}>{account.status}</Badge></div>
          <p className="mt-2 text-[14px] text-ink-600">
            {account.status === "APPLIED" ? `Submitted ${formatDate(account.submittedAt)}. We will email you when it has been decided.` : account.status === "APPROVED" ? "You are approved." : account.decisionNote || "Please contact us if you would like to discuss this."}
          </p>
          {account.status === "APPROVED" ? <div className="mt-4"><ButtonLink href="/partner">Open the partner portal</ButtonLink></div> : null}
        </div>
      </Shell>
    );
  }

  // Step 0: the country decides the labels, the documents and the starting currency, so it comes first.
  if (!account) {
    return (
      <Shell>
        <section className={STEP}>
          <h2 className="text-[17px] font-semibold">Where is your business registered?</h2>
          <p className="mt-1 text-[13px] text-ink-600">This decides which tax details and documents we ask for, and the currency you are billed in.</p>
          <div className="mt-4 max-w-md">
            <AdminForm action={startOnboarding} submitLabel="Continue" pendingLabel="Saving…">
              <Field label="Country" name="country" required><Select name="country" defaultValue="IN">{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
            </AdminForm>
          </div>
        </section>
      </Shell>
    );
  }

  const country = account.country;
  const india = isIndia(country);
  const gaps = gapsFor(loaded!);
  const required = requiredDocuments(country, Boolean(account.taxId));
  const refs = Array.isArray(account.references) ? (account.references as Array<{ name?: string; company?: string; email?: string; phone?: string }>) : [];

  return (
    <Shell>
      <div className="space-y-6">
        {account.status === "INFO_REQUESTED" && account.infoRequest ? (
          <div role="status" className="rounded-(--radius-md) border border-warning-200 bg-warning-50 px-4 py-3 text-[14px] text-warning-800">
            <p className="font-semibold">We need a little more from you</p>
            <p className="mt-1 whitespace-pre-line">{account.infoRequest}</p>
          </div>
        ) : null}

        <AdminForm action={saveOnboarding} submitLabel="Save your details" pendingLabel="Saving…" variant="outline" hidden={{ country }}>
          <section className={STEP + " space-y-4"}>
            <h2 className="text-[17px] font-semibold">1. Your business</h2>
            <p className="text-[13px] text-ink-600">Registered name: <strong>{company?.name ?? user.companyName}</strong> · Country: <strong>{COUNTRIES.find((c) => c.code === country)?.name}</strong>. Change the name under <Link href="/account/company" className="text-accent-700">Account, Company</Link>.</p>
            <div className={GRID}>
              <Field label="Type of entity" name="entityType" required><Select key={account.entityType ?? ""} name="entityType" defaultValue={account.entityType ?? ""}><option value="" disabled>Choose</option>{ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
              <Field label="Trading name" name="tradeName" hint="If different from the registered name."><Input name="tradeName" defaultValue={account.tradeName ?? ""} maxLength={160} /></Field>
              <Field label={registrationLabel(country)} name="registrationNumber" required><Input name="registrationNumber" defaultValue={account.registrationNumber ?? ""} maxLength={60} /></Field>
              <Field label="Date of incorporation" name="incorporatedOn"><Input name="incorporatedOn" type="date" defaultValue={dateInputValue(account.incorporatedOn)} /></Field>
              <Field label={taxIdLabel(country)} name="taxId" required={india} hint={india ? undefined : "If you are registered for tax. Leave blank if not."}><Input name="taxId" defaultValue={account.taxId ?? ""} maxLength={40} /></Field>
              {india ? <Field label="PAN" name="pan" required><Input name="pan" defaultValue={company?.pan ?? ""} maxLength={10} /></Field> : null}
              <Field label="Years in business" name="yearsInBusiness" required><Input name="yearsInBusiness" type="number" min={0} defaultValue={account.yearsInBusiness ?? ""} /></Field>
              <Field label="Number of employees" name="employeeCount"><Input name="employeeCount" type="number" min={0} defaultValue={company?.employeeCount ?? ""} /></Field>
              <Field label="Annual turnover" name="annualTurnoverBand"><Select key={account.annualTurnoverBand ?? ""} name="annualTurnoverBand" defaultValue={account.annualTurnoverBand ?? ""}><option value="">Prefer not to say</option>{TURNOVER_BANDS.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
              <Field label="Website" name="website"><Input name="website" placeholder="https://" defaultValue={account.website ?? ""} maxLength={200} /></Field>
            </div>
          </section>

          <section className={STEP + " space-y-4"}>
            <h2 className="text-[17px] font-semibold">2. Addresses</h2>
            <div className={GRID}>
              <Field label="Registered address" name="addressLine1" required><Input name="addressLine1" defaultValue={company?.addressLine1 ?? ""} maxLength={160} /></Field>
              <Field label="Address line 2" name="addressLine2"><Input name="addressLine2" defaultValue={company?.addressLine2 ?? ""} maxLength={160} /></Field>
              <Field label="City" name="city" required><Input name="city" defaultValue={company?.city ?? ""} maxLength={80} /></Field>
              <Field label={india ? "State" : "State or region"} name="state" required={india}><Input name="state" defaultValue={company?.state ?? ""} maxLength={80} /></Field>
              <Field label={india ? "PIN code" : "Postal code"} name="postcode" required><Input name="postcode" defaultValue={company?.postcode ?? ""} maxLength={12} /></Field>
            </div>
            <Field label="Billing address" name="billingAddress" hint="Only if different from the registered address. Invoices are addressed here."><Textarea name="billingAddress" rows={2} defaultValue={account.billingAddress ?? ""} maxLength={400} /></Field>
          </section>

          <section className={STEP + " space-y-4"}>
            <h2 className="text-[17px] font-semibold">3. People</h2>
            <div className={GRID}>
              <Field label="Main contact" name="contactName" required><Input name="contactName" required defaultValue={account.contactName || user.name || ""} maxLength={120} /></Field>
              <Field label="Main contact email" name="contactEmail" required hint="Order updates go here."><Input name="contactEmail" type="email" required defaultValue={account.contactEmail || user.email} maxLength={200} /></Field>
              <Field label="Phone, with country code" name="contactPhone"><Input name="contactPhone" placeholder="+971 50 000 0000" defaultValue={account.contactPhone ?? ""} maxLength={40} /></Field>
              <span />
              <Field label="Finance contact" name="financeContactName"><Input name="financeContactName" defaultValue={account.financeContactName ?? ""} maxLength={120} /></Field>
              <Field label="Finance contact email" name="financeContactEmail" required hint="Invoices and payment notices go here."><Input name="financeContactEmail" type="email" defaultValue={account.financeContactEmail ?? ""} maxLength={200} /></Field>
              <Field label="Technical contact" name="technicalContactName"><Input name="technicalContactName" defaultValue={account.technicalContactName ?? ""} maxLength={120} /></Field>
              <Field label="Technical contact email" name="technicalContactEmail"><Input name="technicalContactEmail" type="email" defaultValue={account.technicalContactEmail ?? ""} maxLength={200} /></Field>
              <Field label="Authorised signatory" name="signatoryName" required><Input name="signatoryName" defaultValue={account.signatoryName ?? ""} maxLength={120} /></Field>
              <Field label="Signatory's title" name="signatoryTitle" required><Input name="signatoryTitle" defaultValue={account.signatoryTitle ?? ""} maxLength={120} /></Field>
            </div>
          </section>

          <section className={STEP + " space-y-4"}>
            <h2 className="text-[17px] font-semibold">4. What you do</h2>
            <Field label="What you sell, and to whom" name="businessNote" required><Textarea name="businessNote" rows={3} defaultValue={account.businessNote ?? ""} maxLength={1500} /></Field>
            <div className={GRID}>
              <Field label="Customer segments" name="customerSegments" hint="For example SMEs, schools, government."><Input name="customerSegments" defaultValue={account.customerSegments ?? ""} maxLength={500} /></Field>
              <Field label="Countries or regions you serve" name="regionsServed"><Input name="regionsServed" defaultValue={account.regionsServed ?? ""} maxLength={300} /></Field>
              <Field label="Other brands you resell" name="otherBrands"><Input name="otherBrands" defaultValue={account.otherBrands ?? ""} maxLength={300} /></Field>
              <Field label="Microsoft Partner Network ID" name="mpnId" hint="If you have one."><Input name="mpnId" inputMode="numeric" defaultValue={account.mpnId ?? ""} maxLength={10} /></Field>
              <Field label="Microsoft seats you manage today" name="currentMicrosoftSeats"><Input name="currentMicrosoftSeats" type="number" min={0} defaultValue={account.currentMicrosoftSeats ?? ""} /></Field>
              <Field label="Seats you expect to sell a month" name="expectedMonthlySeats"><Input name="expectedMonthlySeats" type="number" min={0} defaultValue={account.expectedMonthlySeats ?? ""} /></Field>
              <Field label="How did you hear about us?" name="hearAboutUs"><Select key={account.hearAboutUs ?? ""} name="hearAboutUs" defaultValue={account.hearAboutUs ?? ""}><option value="">Choose</option>{HEARD_FROM.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
            </div>
          </section>

          <section className={STEP + " space-y-4"}>
            <h2 className="text-[17px] font-semibold">5. Trade references</h2>
            <p className="text-[13px] text-ink-600">One is required; two is better. Businesses we can contact about how you trade.</p>
            {[1, 2].map((n) => {
              const r = refs[n - 1] ?? {};
              return (
                <div key={n} className={GRID}>
                  <Field label={`Reference ${n}: name`} name={`ref${n}Name`} required={n === 1}><Input name={`ref${n}Name`} defaultValue={r.name ?? ""} maxLength={120} /></Field>
                  <Field label="Company" name={`ref${n}Company`}><Input name={`ref${n}Company`} defaultValue={r.company ?? ""} maxLength={160} /></Field>
                  <Field label="Email" name={`ref${n}Email`} required={n === 1}><Input name={`ref${n}Email`} type="email" defaultValue={r.email ?? ""} maxLength={200} /></Field>
                  <Field label="Phone" name={`ref${n}Phone`}><Input name={`ref${n}Phone`} defaultValue={r.phone ?? ""} maxLength={40} /></Field>
                </div>
              );
            })}
          </section>

          <section className={STEP + " space-y-4"}>
            <h2 className="text-[17px] font-semibold">6. Credit and payment</h2>
            <p className="text-[13px] text-ink-600">You are billed in <strong>{account.billingCurrency}</strong>{account.billingCurrency === "INR" ? ", with GST" : ", with no Indian GST (an export; you account for any local tax)"}. Credit and terms are decided by TechZoid; this is what you would like.</p>
            <div className={GRID}>
              <Field label={`Credit you would like (${account.billingCurrency})`} name="requestedCredit"><Input name="requestedCredit" type="number" min={0} defaultValue={account.requestedCreditMinor != null ? account.requestedCreditMinor / 100 : ""} /></Field>
              <Field label="Payment terms you would like" name="requestedPaymentTerms"><Select key={account.requestedPaymentTerms ?? ""} name="requestedPaymentTerms" defaultValue={account.requestedPaymentTerms ?? ""}><option value="">Choose</option>{PAYMENT_TERMS.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
            </div>
          </section>
        </AdminForm>

        <section className={STEP}>
          <h2 className="text-[17px] font-semibold">7. Documents</h2>
          <p className="mt-1 text-[13px] text-ink-600">Required: {required.map((k) => KYC_LABEL_ALL[k]).join("; ")}. PDF, image or Office files up to 10 MB. Only TechZoid staff and your own company can open them. Save your details above first if you changed anything.</p>
          <ul className="mt-3 divide-y divide-line text-[14px]">
            {loaded!.documents.map((d) => (
              <li key={d.documentRef} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span><Link href={`/documents/${d.documentRef}`} className="font-medium text-accent-700">{d.filename}</Link> <span className="text-ink-500">· {KYC_LABEL_ALL[d.kind]} · {formatBytes(d.bytes)}</span> {d.verifiedAt ? <Badge tone="success">Checked</Badge> : null}</span>
                <AdminForm action={removeKycDocument} submitLabel="Remove" pendingLabel="Removing…" variant="outline" compact hidden={{ documentRef: d.documentRef }} />
              </li>
            ))}
            {loaded!.documents.length === 0 ? <li className="py-2.5 text-ink-500">Nothing uploaded yet.</li> : null}
          </ul>
          <div className="mt-4 rounded-(--radius-md) border border-dashed border-line-strong p-4">
            <AdminForm action={uploadKycDocument} submitLabel="Upload" pendingLabel="Uploading…" compact>
              <div className={GRID}>
                <Field label="This is" name="kind" required><Select name="kind" defaultValue={required[0]}>{offeredDocuments(country).map((k) => <option key={k} value={k}>{KYC_LABEL_ALL[k]}</option>)}</Select></Field>
                <Field label="File" name="document" required><Input name="document" type="file" required accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx" /></Field>
              </div>
            </AdminForm>
          </div>
        </section>

        <section className={STEP}>
          <h2 className="text-[17px] font-semibold">8. Declarations and submit</h2>
          {gaps.length > 0 ? <p className="mt-2 text-[14px] text-ink-700">Still needed: {gaps.join(", ")}.</p> : <p className="mt-2 text-[14px] text-success-700">Everything required is in.</p>}
          <div className="mt-4">
            <AdminForm action={submitOnboarding} submitLabel={account.status === "INFO_REQUESTED" ? "Submit again" : "Submit application"} pendingLabel="Submitting…">
              <div className="space-y-3">
                <Checkbox name="declaration" required label="I confirm the details and documents are true and that I am authorised to apply for this company. I accept TechZoid's reseller terms, and understand that approval, pricing and credit are decided by TechZoid." />
                <Checkbox name="compliance" required label="My company is not subject to sanctions, does not sell to sanctioned parties, and complies with applicable anti-bribery and anti-corruption law." />
                <Checkbox name="dataConsent" required label="I agree that TechZoid may process this information, and contact the references given, to assess this application." />
              </div>
            </AdminForm>
          </div>
        </section>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold text-graphite-900">Reseller application</h1>
        <p className="mt-1 mb-6 text-[15px] text-ink-600">Saved as a draft as you go. Nothing is sent to TechZoid until you submit.</p>
        {children}
      </div>
    </div>
  );
}
