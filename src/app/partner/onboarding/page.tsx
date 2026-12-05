import type { Metadata } from "next";
import Link from "next/link";

import { AdminForm } from "@/components/admin/admin-form";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { acceptResellerTerms, removeKycDocument, saveOnboarding, sendOnboardingCode, startOnboarding, submitOnboarding, uploadKycDocument, verifyOnboardingCode } from "@/app/partner/actions";
import { requireUser } from "@/lib/auth/guards";
import { formatBytes } from "@/lib/documents";
import { isBlockedCountry } from "@/lib/reseller/compliance";
import { COUNTRIES, countryName, ENTITY_TYPES, HEARD_FROM, isIndia, KYC_LABEL_ALL, offeredDocuments, PAYMENT_TERMS, registrationLabel, requiredDocuments, taxIdLabel, TURNOVER_BANDS } from "@/lib/reseller/countries";
import { EDITABLE, gapsFor, loadOnboarding, ownersOf, referencesOf } from "@/lib/reseller/onboarding";
import { TermsDocument } from "@/components/reseller/terms-document";
import { renderedBody } from "@/lib/reseller/terms";
import { DECLARATIONS, isStepKey, STEPS, type StepKey } from "@/lib/reseller/validation";
import { dateInputValue, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller application", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CARD = "rounded-(--radius-lg) border border-line bg-white p-6 sm:p-8";
const GRID = "grid gap-4 sm:grid-cols-2";
type Loaded = NonNullable<Awaited<ReturnType<typeof loadOnboarding>>>;

function done(loaded: Loaded | null): Record<StepKey, boolean> {
  const none = Object.fromEntries(STEPS.map((s) => [s.key, false])) as Record<StepKey, boolean>;
  if (!loaded) return none;
  const { account, documents } = loaded;
  const c = account.company;
  const india = isIndia(account.country);
  const verified = Boolean(account.contactEmailVerifiedAt) && account.contactEmailVerified?.toLowerCase() === account.contactEmail.toLowerCase();
  return {
    country: true,
    business: Boolean(account.entityType && account.registrationNumber && account.yearsInBusiness != null && (!india || (account.taxId && c.pan))),
    addresses: Boolean(c.addressLine1 && c.city && c.postcode && (!india || c.state)),
    people: Boolean(verified && account.financeContactEmail && account.signatoryName && account.signatoryTitle),
    ownership: Boolean((ownersOf(account).length > 0 || account.noOwnerOver25) && account.pepDeclared != null),
    profile: Boolean(account.businessNote),
    credit: referencesOf(account).some((r) => r?.name && r?.email),
    documents: requiredDocuments(account.country, Boolean(account.taxId)).every((k) => documents.some((d) => d.kind === k)),
    terms: Boolean(loaded.termsInfo.accepted),
    review: false,
  };
}

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ step?: string; saved?: string }> }) {
  const user = await requireUser("/partner/onboarding");
  const params = await searchParams;
  if (!user.companyId) {
    return (
      <Shell>
        <div className={CARD}>
          <h2 className="text-[18.5px] font-semibold">Add your company first</h2>
          <p className="mt-2 text-[16px] text-ink-600">An application is made on behalf of a company. Add yours to your account, then come back here.</p>
          <div className="mt-4"><ButtonLink href="/account/company">Add your company</ButtonLink></div>
        </div>
      </Shell>
    );
  }
  const loaded = await loadOnboarding(user.companyId);
  const account = loaded?.account;

  if (account && !EDITABLE.includes(account.status)) {
    return (
      <Shell>
        <div className={CARD}>
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-[18.5px] font-semibold">Your application</h2><Badge tone={account.status === "APPROVED" ? "success" : account.status === "REJECTED" ? "danger" : "warning"}>{account.status}</Badge></div>
          <p className="mt-2 text-[16px] text-ink-600">
            {account.status === "APPLIED" ? `Submitted ${formatDate(account.submittedAt)}. We are checking the details and documents, and will email you when it has been decided.` : account.status === "APPROVED" ? "You are approved." : account.decisionNote || "Please contact us if you would like to discuss this."}
          </p>
          {account.status === "APPROVED" ? <div className="mt-4"><ButtonLink href="/partner">Open the partner portal</ButtonLink></div> : null}
        </div>
      </Shell>
    );
  }

  const progress = done(loaded);
  const requested = isStepKey(params.step) ? params.step : null;
  const step: StepKey = !account ? "country" : requested ?? STEPS.find((s) => !progress[s.key])?.key ?? "review";
  const index = STEPS.findIndex((s) => s.key === step);
  const completed = STEPS.filter((s) => progress[s.key] && s.key !== "review").length;

  return (
    <Shell>
      {account?.status === "INFO_REQUESTED" && account.infoRequest ? (
        <div role="status" className="mb-6 rounded-(--radius-md) border border-warning-200 bg-warning-50 px-4 py-3 text-[16px] text-warning-800">
          <p className="font-semibold">We need a little more from you</p>
          <p className="mt-1 whitespace-pre-line">{account.infoRequest}</p>
        </div>
      ) : null}
      <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
        <aside>
          <p className="text-[15px] font-medium text-ink-600">{completed} of {STEPS.length - 1} sections complete</p>
          <div className="mt-2 h-2 rounded-full bg-ink-100"><div className="h-2 rounded-full bg-graphite-900" style={{ width: `${(completed / (STEPS.length - 1)) * 100}%` }} /></div>
          <ol className="mt-5 space-y-1">
            {STEPS.map((s, i) => {
              const active = s.key === step;
              const enabled = Boolean(account) || s.key === "country";
              return (
                <li key={s.key}>
                  {enabled ? (
                    <Link href={`/partner/onboarding?step=${s.key}`} aria-current={active ? "step" : undefined} className={active ? "flex items-center gap-3 rounded-(--radius-md) bg-graphite-900 px-3 py-2 text-[16px] font-medium text-white" : "flex items-center gap-3 rounded-(--radius-md) px-3 py-2 text-[16px] text-ink-700 hover:bg-surface-muted"}>
                      <Dot n={i + 1} ok={progress[s.key]} active={active} />{s.label}
                    </Link>
                  ) : (
                    <span className="flex items-center gap-3 px-3 py-2 text-[16px] text-ink-400"><Dot n={i + 1} ok={false} active={false} />{s.label}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </aside>

        <div className="min-w-0">
          {step === "country" ? <CountryStep current={account?.country} /> : null}
          {account && loaded ? (
            <>
              {step === "business" ? <BusinessStep loaded={loaded} /> : null}
              {step === "addresses" ? <AddressStep loaded={loaded} /> : null}
              {step === "people" ? <PeopleStep loaded={loaded} saved={params.saved === "1"} userName={user.name ?? ""} /> : null}
              {step === "ownership" ? <OwnershipStep loaded={loaded} /> : null}
              {step === "profile" ? <ProfileStep loaded={loaded} /> : null}
              {step === "credit" ? <CreditStep loaded={loaded} /> : null}
              {step === "documents" ? <DocumentsStep loaded={loaded} /> : null}
              {step === "terms" ? <TermsStep loaded={loaded} /> : null}
              {step === "review" ? <ReviewStep loaded={loaded} progress={progress} /> : null}
              {step !== "country" && step !== "review" ? (
                <p className="mt-4 text-[15px]">
                  {index > 0 ? <Link href={`/partner/onboarding?step=${STEPS[index - 1]!.key}`} className="text-accent-700">← Back</Link> : null}
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </Shell>
  );
}

function Dot({ n, ok, active }: { n: number; ok: boolean; active: boolean }) {
  return (
    <span aria-hidden="true" className={ok ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-700 text-[13.5px] font-semibold text-white" : active ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[13.5px] font-semibold text-graphite-900" : "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-[13.5px] text-ink-500"}>{ok ? "✓" : n}</span>
  );
}

function Heading({ title, body }: { title: string; body?: string }) {
  return (
    <header className="mb-5">
      <h2 className="text-[19px] font-semibold text-graphite-900">{title}</h2>
      {body ? <p className="mt-1 text-[16px] leading-relaxed text-ink-600">{body}</p> : null}
    </header>
  );
}

function CountryStep({ current }: { current?: string }) {
  return (
    <section className={CARD}>
      <Heading title="Where is your business registered?" body="This decides which tax details and documents we ask for, the currency you are billed in, and which compliance checks apply. Some countries cannot be accepted at present." />
      <div className="max-w-md">
        <AdminForm action={startOnboarding} submitLabel="Continue" pendingLabel="Saving…">
          <Field label="Country of registration" name="country" required><Select name="country" defaultValue={current ?? "IN"}>{COUNTRIES.map((c) => <option key={c.code} value={c.code} disabled={isBlockedCountry(c.code)}>{c.name}{isBlockedCountry(c.code) ? " (not available)" : ""}</option>)}</Select></Field>
        </AdminForm>
      </div>
    </section>
  );
}

function BusinessStep({ loaded }: { loaded: Loaded }) {
  const { account } = loaded;
  const company = account.company;
  const india = isIndia(account.country);
  return (
    <section className={CARD}>
      <Heading title="Your business" body={`Registered name: ${company.name}. Country: ${countryName(account.country)}. Change the name under Account, Company.`} />
      <AdminForm action={saveOnboarding} submitLabel="Save and continue" pendingLabel="Saving…" hidden={{ step: "business" }}>
        <div className={GRID}>
          <Field label="Type of entity" name="entityType" required><Select key={account.entityType ?? ""} name="entityType" defaultValue={account.entityType ?? ""}><option value="" disabled>Choose</option>{ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
          <Field label="Trading name" name="tradeName" hint="If different from the registered name."><Input name="tradeName" defaultValue={account.tradeName ?? ""} maxLength={160} /></Field>
          <Field label={registrationLabel(account.country)} name="registrationNumber" required><Input name="registrationNumber" defaultValue={account.registrationNumber ?? ""} maxLength={60} /></Field>
          <Field label="Date of incorporation" name="incorporatedOn"><Input name="incorporatedOn" type="date" defaultValue={dateInputValue(account.incorporatedOn)} /></Field>
          <Field label={taxIdLabel(account.country)} name="taxId" required={india} hint={india ? "15 characters." : "If you are registered for tax. Leave blank if not."}><Input name="taxId" defaultValue={account.taxId ?? ""} maxLength={40} /></Field>
          {india ? <Field label="PAN" name="pan" required><Input name="pan" defaultValue={company.pan ?? ""} maxLength={10} /></Field> : null}
          <Field label="Years in business" name="yearsInBusiness" required><Input name="yearsInBusiness" type="number" min={0} defaultValue={account.yearsInBusiness ?? ""} /></Field>
          <Field label="Number of employees" name="employeeCount"><Input name="employeeCount" type="number" min={0} defaultValue={company.employeeCount ?? ""} /></Field>
          <Field label="Annual turnover" name="annualTurnoverBand"><Select key={account.annualTurnoverBand ?? ""} name="annualTurnoverBand" defaultValue={account.annualTurnoverBand ?? ""}><option value="">Prefer not to say</option>{TURNOVER_BANDS.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
          <Field label="Website" name="website" hint="Used to check your email domain."><Input name="website" placeholder="https://" defaultValue={account.website ?? ""} maxLength={200} /></Field>
        </div>
      </AdminForm>
    </section>
  );
}

function AddressStep({ loaded }: { loaded: Loaded }) {
  const { account } = loaded;
  const c = account.company;
  const india = isIndia(account.country);
  return (
    <section className={CARD}>
      <Heading title="Addresses" body="Your registered office, and where invoices should be addressed if that is somewhere else." />
      <AdminForm action={saveOnboarding} submitLabel="Save and continue" pendingLabel="Saving…" hidden={{ step: "addresses" }}>
        <div className={GRID}>
          <Field label="Registered address" name="addressLine1" required><Input name="addressLine1" defaultValue={c.addressLine1 ?? ""} maxLength={160} /></Field>
          <Field label="Address line 2" name="addressLine2"><Input name="addressLine2" defaultValue={c.addressLine2 ?? ""} maxLength={160} /></Field>
          <Field label="City" name="city" required><Input name="city" defaultValue={c.city ?? ""} maxLength={80} /></Field>
          <Field label={india ? "State" : "State or region"} name="state" required={india}><Input name="state" defaultValue={c.state ?? ""} maxLength={80} /></Field>
          <Field label={india ? "PIN code" : "Postal code"} name="postcode" required><Input name="postcode" defaultValue={c.postcode ?? ""} maxLength={12} /></Field>
        </div>
        <Field label="Billing address" name="billingAddress" hint="Only if different from the registered address."><Textarea name="billingAddress" rows={2} defaultValue={account.billingAddress ?? ""} maxLength={400} /></Field>
      </AdminForm>
    </section>
  );
}

function PeopleStep({ loaded, saved, userName }: { loaded: Loaded; saved: boolean; userName: string }) {
  const { account } = loaded;
  const verified = Boolean(account.contactEmailVerifiedAt) && account.contactEmailVerified?.toLowerCase() === account.contactEmail.toLowerCase();
  return (
    <div className="space-y-6">
      <section className={CARD}>
        <Heading title="People and official email" body="Use your company's own email address for the main contact: personal webmail cannot be used. You will confirm it with a one-time code." />
        <AdminForm action={saveOnboarding} submitLabel="Save" pendingLabel="Saving…" hidden={{ step: "people" }}>
          <div className={GRID}>
            <Field label="Main contact" name="contactName" required><Input name="contactName" defaultValue={account.contactName || userName} maxLength={120} /></Field>
            <Field label="Official email" name="contactEmail" required hint="Order updates and notices go here."><Input name="contactEmail" type="email" defaultValue={account.contactEmail} maxLength={200} /></Field>
            <Field label="Phone, with country code" name="contactPhone"><Input name="contactPhone" placeholder="+971 50 000 0000" defaultValue={account.contactPhone ?? ""} maxLength={40} /></Field>
            <span />
            <Field label="Finance contact" name="financeContactName"><Input name="financeContactName" defaultValue={account.financeContactName ?? ""} maxLength={120} /></Field>
            <Field label="Finance contact email" name="financeContactEmail" required hint="Invoices and payment notices go here."><Input name="financeContactEmail" type="email" defaultValue={account.financeContactEmail ?? ""} maxLength={200} /></Field>
            <Field label="Technical contact" name="technicalContactName"><Input name="technicalContactName" defaultValue={account.technicalContactName ?? ""} maxLength={120} /></Field>
            <Field label="Technical contact email" name="technicalContactEmail"><Input name="technicalContactEmail" type="email" defaultValue={account.technicalContactEmail ?? ""} maxLength={200} /></Field>
            <Field label="Authorised signatory" name="signatoryName" required><Input name="signatoryName" defaultValue={account.signatoryName ?? ""} maxLength={120} /></Field>
            <Field label="Signatory's title" name="signatoryTitle" required><Input name="signatoryTitle" defaultValue={account.signatoryTitle ?? ""} maxLength={120} /></Field>
          </div>
        </AdminForm>
      </section>

      <section className={CARD} id="verify">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-[18.5px] font-semibold text-graphite-900">Verify your official email</h3>
          {verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Not verified</Badge>}
        </div>
        {verified ? (
          <div className="mt-3 text-[16px] text-ink-700">
            <p>{account.contactEmail} was verified on {formatDate(account.contactEmailVerifiedAt)}.</p>
            <p className="mt-4"><ButtonLink href="/partner/onboarding?step=ownership">Continue to ownership</ButtonLink></p>
          </div>
        ) : (
          <div className="mt-3 space-y-5">
            <p className="text-[16px] text-ink-600">{saved ? "Your details are saved. " : "Save your details first if you changed the email. "}We will send a 6-digit code to <strong>{account.contactEmail}</strong>. Enter it here within 10 minutes.</p>
            <AdminForm action={sendOnboardingCode} submitLabel="Send me a code" pendingLabel="Sending…" variant="outline" compact />
            <AdminForm action={verifyOnboardingCode} submitLabel="Verify" pendingLabel="Checking…" compact>
              <Field label="6-digit code" name="code" required><Input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} className="max-w-[10rem] font-mono tracking-widest" /></Field>
            </AdminForm>
          </div>
        )}
      </section>
    </div>
  );
}

function OwnershipStep({ loaded }: { loaded: Loaded }) {
  const { account } = loaded;
  const owners = ownersOf(account);
  return (
    <section className={CARD}>
      <Heading title="Ownership and control" body="Regulators and Microsoft expect us to know who ultimately owns and controls a reseller. List every person who owns or controls 25% or more, directly or indirectly." />
      <AdminForm action={saveOnboarding} submitLabel="Save and continue" pendingLabel="Saving…" hidden={{ step: "ownership" }}>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((n) => {
            const o = owners[n - 1];
            return (
              <div key={n} className="grid gap-3 sm:grid-cols-[1.6fr_1.2fr_6rem_1.2fr]">
                <Field label={n === 1 ? "Full name" : `Owner ${n}`} name={`owner${n}Name`}><Input name={`owner${n}Name`} defaultValue={o?.name ?? ""} maxLength={120} /></Field>
                <Field label={n === 1 ? "Country of residence or registration" : "Country"} name={`owner${n}Country`}><Select key={o?.country ?? ""} name={`owner${n}Country`} defaultValue={o?.country ?? ""}><option value="">Choose</option>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
                <Field label="Share %" name={`owner${n}Percent`}><Input name={`owner${n}Percent`} type="number" min={0} max={100} step="0.01" defaultValue={o?.percent ?? ""} /></Field>
                <Field label="Role" name={`owner${n}Role`}><Input name={`owner${n}Role`} placeholder="Director, shareholder" defaultValue={o?.role ?? ""} maxLength={80} /></Field>
              </div>
            );
          })}
        </div>
        <Checkbox name="noOwnerOver25" defaultChecked={Boolean(account.noOwnerOver25)} label="No individual owns or controls 25% or more (for example a listed company or widely held)." />
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field label="Is any owner, director or signatory a politically exposed person (PEP)?" name="pepDeclared" required hint="A senior public official, or a close family member or associate of one."><Select key={String(account.pepDeclared)} name="pepDeclared" defaultValue={account.pepDeclared == null ? "" : account.pepDeclared ? "yes" : "no"}><option value="" disabled>Choose</option><option value="no">No</option><option value="yes">Yes</option></Select></Field>
          <Field label="If yes: who, and what position" name="pepDetails"><Textarea name="pepDetails" rows={2} defaultValue={account.pepDetails ?? ""} maxLength={600} /></Field>
        </div>
      </AdminForm>
    </section>
  );
}

function ProfileStep({ loaded }: { loaded: Loaded }) {
  const { account } = loaded;
  return (
    <section className={CARD}>
      <Heading title="Your trade profile" body="What you sell and to whom, so we can see how you will use the portal." />
      <AdminForm action={saveOnboarding} submitLabel="Save and continue" pendingLabel="Saving…" hidden={{ step: "profile" }}>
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
      </AdminForm>
    </section>
  );
}

function CreditStep({ loaded }: { loaded: Loaded }) {
  const { account } = loaded;
  const refs = referencesOf(account);
  return (
    <section className={CARD}>
      <Heading title="Trade references and credit" body={`You are billed in ${account.billingCurrency}${account.billingCurrency === "INR" ? ", with GST" : ", with no Indian GST (an export; you account for any local tax)"}. Credit and terms are decided by TechZoid; this is what you would like.`} />
      <AdminForm action={saveOnboarding} submitLabel="Save and continue" pendingLabel="Saving…" hidden={{ step: "credit" }}>
        {[1, 2].map((n) => {
          const r = refs[n - 1] ?? {};
          return (
            <div key={n} className={GRID}>
              <Field label={`Trade reference ${n}: name`} name={`ref${n}Name`} required={n === 1}><Input name={`ref${n}Name`} defaultValue={r.name ?? ""} maxLength={120} /></Field>
              <Field label="Company" name={`ref${n}Company`}><Input name={`ref${n}Company`} defaultValue={r.company ?? ""} maxLength={160} /></Field>
              <Field label="Email" name={`ref${n}Email`} required={n === 1}><Input name={`ref${n}Email`} type="email" defaultValue={r.email ?? ""} maxLength={200} /></Field>
              <Field label="Phone" name={`ref${n}Phone`}><Input name={`ref${n}Phone`} defaultValue={r.phone ?? ""} maxLength={40} /></Field>
            </div>
          );
        })}
        <div className={GRID}>
          <Field label={`Credit you would like (${account.billingCurrency})`} name="requestedCredit"><Input name="requestedCredit" type="number" min={0} defaultValue={account.requestedCreditMinor != null ? account.requestedCreditMinor / 100 : ""} /></Field>
          <Field label="Payment terms you would like" name="requestedPaymentTerms"><Select key={account.requestedPaymentTerms ?? ""} name="requestedPaymentTerms" defaultValue={account.requestedPaymentTerms ?? ""}><option value="">Choose</option>{PAYMENT_TERMS.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
        </div>
      </AdminForm>
    </section>
  );
}

function DocumentsStep({ loaded }: { loaded: Loaded }) {
  const { account, documents } = loaded;
  const required = requiredDocuments(account.country, Boolean(account.taxId));
  return (
    <section className={CARD}>
      <Heading title="Documents" body={`Required: ${required.map((k) => KYC_LABEL_ALL[k]).join("; ")}. PDF, image or Office files up to 10 MB. Only TechZoid staff and your own company can open them.`} />
      <ul className="divide-y divide-line text-[16px]">
        {required.map((k) => (
          <li key={k} className="flex items-center gap-2 py-2"><span aria-hidden="true">{documents.some((d) => d.kind === k) ? "✓" : "○"}</span><span className={documents.some((d) => d.kind === k) ? "text-ink-700" : "font-medium text-graphite-900"}>{KYC_LABEL_ALL[k]}</span></li>
        ))}
      </ul>
      <h3 className="mt-6 text-[16.5px] font-semibold">Uploaded</h3>
      <ul className="mt-2 divide-y divide-line text-[16px]">
        {documents.map((d) => (
          <li key={d.documentRef} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <span><Link href={`/documents/${d.documentRef}`} className="font-medium text-accent-700">{d.filename}</Link> <span className="text-ink-500">· {KYC_LABEL_ALL[d.kind]} · {formatBytes(d.bytes)}</span> {d.verifiedAt ? <Badge tone="success">Checked</Badge> : null}</span>
            <AdminForm action={removeKycDocument} submitLabel="Remove" pendingLabel="Removing…" variant="outline" compact hidden={{ documentRef: d.documentRef }} />
          </li>
        ))}
        {documents.length === 0 ? <li className="py-2.5 text-ink-500">Nothing uploaded yet.</li> : null}
      </ul>
      <div className="mt-4 rounded-(--radius-md) border border-dashed border-line-strong p-4">
        <AdminForm action={uploadKycDocument} submitLabel="Upload" pendingLabel="Uploading…" compact>
          <div className={GRID}>
            <Field label="This is" name="kind" required><Select name="kind" defaultValue={required.find((k) => !documents.some((d) => d.kind === k)) ?? required[0]}>{offeredDocuments(account.country).map((k) => <option key={k} value={k}>{KYC_LABEL_ALL[k]}</option>)}</Select></Field>
            <Field label="File" name="document" required><Input name="document" type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx" /></Field>
          </div>
        </AdminForm>
      </div>
      <p className="mt-6"><ButtonLink href="/partner/onboarding?step=terms">Continue to the legal terms</ButtonLink></p>
    </section>
  );
}

async function TermsStep({ loaded }: { loaded: Loaded }) {
  const { account, termsInfo } = loaded;
  const published = termsInfo.published;
  if (!published) {
    return (
      <section className={CARD}>
        <Heading title="Legal terms" />
        <p className="rounded-(--radius-md) bg-warning-50 px-4 py-3 text-[16px] text-warning-800">The reseller terms have not been published yet, so the application cannot be submitted. Please contact TechZoid and we will let you know when they are ready. Everything you have entered is saved.</p>
      </section>
    );
  }
  const accepted = termsInfo.accepted;
  return (
    <section className={CARD}>
      <Heading title="Legal terms and conditions" body="Please read the terms below in full. By accepting them you agree, on behalf of your company, to be bound by them from the moment your application is approved." />
      <p className="mb-3 text-[15px] text-ink-500">{published.title} · version {published.version} · <Link href={`/partner/terms/${encodeURIComponent(published.version)}`} className="text-accent-700" target="_blank">open as a printable page</Link></p>
      <div className="max-h-[26rem] overflow-y-auto rounded-(--radius-md) border border-line bg-surface-muted p-5" tabIndex={0} aria-label="Reseller terms and conditions">
        <TermsDocument body={await renderedBody(published.body)} />
      </div>
      {accepted ? (
        <div className="mt-6 rounded-(--radius-md) bg-success-50 px-4 py-3 text-[16px] text-success-700">
          <p className="font-semibold">Accepted</p>
          <p className="mt-1">Signed by {accepted.signedName}, {accepted.signedTitle}, on {formatDate(accepted.acceptedAt)} (version {accepted.termsVersion}).</p>
          <p className="mt-3"><ButtonLink href="/partner/onboarding?step=review">Continue to review</ButtonLink></p>
        </div>
      ) : (
        <div className="mt-6">
          <h3 className="text-[16.5px] font-semibold">Accept and sign</h3>
          <p className="mt-1 text-[15px] text-ink-600">Your typed name is your signature. It must be your company&rsquo;s authorised signatory: <strong>{account.signatoryName || "not named yet (add it under People and email)"}</strong>.</p>
          <div className="mt-3">
            <AdminForm action={acceptResellerTerms} submitLabel="Accept the terms and sign" pendingLabel="Recording…">
              <div className="space-y-3">
                <Checkbox name="read" label="I have read and understood the reseller terms and conditions above." />
                <Checkbox name="authority" label={`I am authorised to bind ${account.company.name} to them.`} />
              </div>
              <div className={GRID}>
                <Field label="Full name (your signature)" name="signedName" required><Input name="signedName" autoComplete="name" maxLength={120} /></Field>
                <Field label="Title" name="signedTitle" required><Input name="signedTitle" defaultValue={account.signatoryTitle ?? ""} maxLength={120} /></Field>
              </div>
            </AdminForm>
          </div>
          <p className="mt-3 text-[13.5px] text-ink-500">We record the version, a digest of the exact text shown, the date and time, your name and title, and a network address identifier as evidence of acceptance.</p>
        </div>
      )}
    </section>
  );
}

function ReviewStep({ loaded, progress }: { loaded: Loaded; progress: Record<StepKey, boolean> }) {
  const { account } = loaded;
  const gaps = gapsFor(loaded);
  const c = account.company;
  const row = (label: string, value: React.ReactNode) => (<><dt className="text-ink-500">{label}</dt><dd className="min-w-0 break-words">{value || "—"}</dd></>);
  const section = (key: StepKey, title: string, children: React.ReactNode) => (
    <section className="border-t border-line pt-4">
      <div className="flex items-center justify-between gap-3"><h3 className="text-[16.5px] font-semibold">{title} {progress[key] ? <span className="text-success-700">✓</span> : <span className="text-warning-700">incomplete</span>}</h3><Link href={`/partner/onboarding?step=${key}`} className="text-[15px] text-accent-700">Edit</Link></div>
      <dl className="mt-2 grid grid-cols-[11rem_1fr] gap-y-1 text-[16px]">{children}</dl>
    </section>
  );
  const refs = referencesOf(account);
  return (
    <section className={CARD}>
      <Heading title="Review and submit" body="Check everything below. Once you submit, TechZoid screens and verifies the application; you can only edit it again if we ask for more information." />
      <div className="space-y-4">
        {section("business", "Business", <>{row("Entity", account.entityType)}{row("Registration number", account.registrationNumber)}{row(taxIdLabel(account.country), account.taxId)}{isIndia(account.country) ? row("PAN", c.pan) : null}{row("Years in business", account.yearsInBusiness)}</>)}
        {section("addresses", "Addresses", <>{row("Registered", [c.addressLine1, c.addressLine2, c.city, c.state, c.postcode].filter(Boolean).join(", "))}{row("Billing", account.billingAddress)}</>)}
        {section("people", "People and email", <>{row("Official email", <>{account.contactEmail} {account.contactEmailVerifiedAt ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Not verified</Badge>}</>)}{row("Finance email", account.financeContactEmail)}{row("Signatory", account.signatoryName ? `${account.signatoryName}, ${account.signatoryTitle ?? ""}` : null)}</>)}
        {section("ownership", "Ownership", <>{row("Owners", ownersOf(account).map((o) => `${o.name} (${countryName(o.country)}, ${o.percent}%)`).join("; ") || (account.noOwnerOver25 ? "Nobody owns 25% or more" : null))}{row("PEP involved", account.pepDeclared == null ? null : account.pepDeclared ? "Yes" : "No")}</>)}
        {section("profile", "Trade profile", <>{row("What you sell", account.businessNote)}{row("Microsoft partner ID", account.mpnId)}</>)}
        {section("credit", "References and credit", <>{row("References", refs.map((r) => [r.name, r.company].filter(Boolean).join(", ")).join("; "))}{row("Credit requested", account.requestedCreditMinor != null ? `${account.billingCurrency} ${account.requestedCreditMinor / 100}` : null)}{row("Terms requested", account.requestedPaymentTerms)}</>)}
        {section("documents", "Documents", <>{row("Uploaded", loaded.documents.map((d) => KYC_LABEL_ALL[d.kind]).join("; "))}</>)}
        {section("terms", "Legal terms", <>{row("Accepted", loaded.termsInfo.accepted ? `Version ${loaded.termsInfo.accepted.termsVersion}, signed by ${loaded.termsInfo.accepted.signedName} on ${formatDate(loaded.termsInfo.accepted.acceptedAt)}` : null)}</>)}
      </div>
      <div className="mt-6 border-t border-line pt-5">
        {gaps.length > 0 ? <p className="rounded-(--radius-md) bg-warning-50 px-4 py-3 text-[16px] text-warning-800">Still needed: {gaps.join(", ")}.</p> : <p className="text-[16px] text-success-700">Everything required is in.</p>}
        <div className="mt-4">
          <AdminForm action={submitOnboarding} submitLabel={account.status === "INFO_REQUESTED" ? "Submit again" : "Submit application"} pendingLabel="Submitting…">
            <div className="space-y-3">{DECLARATIONS.map((d) => <Checkbox key={d.key} name={d.key} label={d.label} />)}</div>
          </AdminForm>
        </div>
      </div>
    </section>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-bold text-graphite-900">Reseller application</h1>
        <p className="mt-1 mb-6 text-[16.5px] text-ink-600">Saved as you go. Nothing is sent to TechZoid until you submit.</p>
        {children}
      </div>
    </div>
  );
}
