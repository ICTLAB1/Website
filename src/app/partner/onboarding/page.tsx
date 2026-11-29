import type { Metadata } from "next";
import Link from "next/link";

import { AdminForm } from "@/components/admin/admin-form";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { removeKycDocument, saveOnboarding, submitOnboarding, uploadKycDocument } from "@/app/partner/actions";
import { requireUser } from "@/lib/auth/guards";
import { formatBytes } from "@/lib/documents";
import { EDITABLE, gapsFor, KYC_LABEL, loadOnboarding } from "@/lib/reseller/onboarding";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller application", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STEP = "rounded-(--radius-lg) border border-line bg-white p-6";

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
  const gaps = loaded ? gapsFor(loaded) : ["everything below"];

  return (
    <Shell>
      {account && !editable ? (
        <div className={STEP}>
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-[17px] font-semibold">Your application</h2><Badge tone={account.status === "APPROVED" ? "success" : account.status === "REJECTED" ? "danger" : "warning"}>{account.status}</Badge></div>
          <p className="mt-2 text-[14px] text-ink-600">
            {account.status === "APPLIED" ? `Submitted ${formatDate(account.submittedAt)}. We will email you when it has been decided.` : account.status === "APPROVED" ? "You are approved." : account.decisionNote || "Please contact us if you would like to discuss this."}
          </p>
          {account.status === "APPROVED" ? <div className="mt-4"><ButtonLink href="/partner">Open the partner portal</ButtonLink></div> : null}
        </div>
      ) : (
        <div className="space-y-6">
          {account?.status === "INFO_REQUESTED" && account.infoRequest ? (
            <div role="status" className="rounded-(--radius-md) border border-warning-200 bg-warning-50 px-4 py-3 text-[14px] text-warning-800">
              <p className="font-semibold">We need a little more from you</p>
              <p className="mt-1 whitespace-pre-line">{account.infoRequest}</p>
            </div>
          ) : null}

          <section className={STEP}>
            <h2 className="text-[17px] font-semibold">1. About your business</h2>
            <p className="mt-1 text-[13px] text-ink-600">Registered name: <strong>{company?.name ?? user.companyName}</strong>. Change it under <Link href="/account/company" className="text-accent-700">Account, Company</Link>.</p>
            <div className="mt-4">
              <AdminForm action={saveOnboarding} submitLabel="Save" pendingLabel="Saving…" variant="outline">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Contact name" name="contactName" required><Input name="contactName" required defaultValue={account?.contactName || user.name || ""} maxLength={120} /></Field>
                  <Field label="Contact email" name="contactEmail" required hint="Order and account emails go here."><Input name="contactEmail" type="email" required defaultValue={account?.contactEmail || user.email} maxLength={200} /></Field>
                  <Field label="Phone" name="contactPhone"><Input name="contactPhone" defaultValue={account?.contactPhone ?? ""} maxLength={40} /></Field>
                  <Field label="Trading name" name="tradeName"><Input name="tradeName" defaultValue={account?.tradeName ?? ""} maxLength={160} /></Field>
                  <Field label="GSTIN" name="gstin" required><Input name="gstin" required defaultValue={company?.gstin ?? ""} maxLength={15} /></Field>
                  <Field label="PAN" name="pan" required><Input name="pan" required defaultValue={company?.pan ?? ""} maxLength={10} /></Field>
                  <Field label="Registered address" name="addressLine1" required><Input name="addressLine1" required defaultValue={company?.addressLine1 ?? ""} maxLength={160} /></Field>
                  <Field label="City" name="city" required><Input name="city" required defaultValue={company?.city ?? ""} maxLength={80} /></Field>
                  <Field label="State" name="state" required><Input name="state" required defaultValue={company?.state ?? ""} maxLength={80} /></Field>
                  <Field label="PIN code" name="postcode" required><Input name="postcode" required defaultValue={company?.postcode ?? ""} maxLength={10} /></Field>
                  <Field label="Website" name="website"><Input name="website" placeholder="https://" defaultValue={account?.website ?? ""} maxLength={200} /></Field>
                  <Field label="Microsoft Partner Network ID" name="mpnId" hint="If you have one."><Input name="mpnId" inputMode="numeric" defaultValue={account?.mpnId ?? ""} maxLength={10} /></Field>
                  <Field label="Years in business" name="yearsInBusiness" required><Input name="yearsInBusiness" type="number" min={0} required defaultValue={account?.yearsInBusiness ?? ""} /></Field>
                  <Field label="Seats you expect to sell a month" name="expectedMonthlySeats"><Input name="expectedMonthlySeats" type="number" min={0} defaultValue={account?.expectedMonthlySeats ?? ""} /></Field>
                </div>
                <Field label="Your customers and what you sell" name="businessNote" required hint="Who you sell to, and roughly what."><Textarea name="businessNote" rows={4} required defaultValue={account?.businessNote ?? ""} maxLength={1500} /></Field>
              </AdminForm>
            </div>
          </section>

          <section className={STEP}>
            <h2 className="text-[17px] font-semibold">2. Documents</h2>
            <p className="mt-1 text-[13px] text-ink-600">A GST certificate and a PAN card are required. PDF, image or Office files up to 10 MB. Only TechZoid staff and your own company can open them.</p>
            {!account ? <p className="mt-3 text-[14px] text-ink-600">Save your business details first, then upload documents.</p> : (
              <>
                <ul className="mt-3 divide-y divide-line text-[14px]">
                  {loaded!.documents.map((d) => (
                    <li key={d.documentRef} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                      <span><Link href={`/documents/${d.documentRef}`} className="font-medium text-accent-700">{d.filename}</Link> <span className="text-ink-500">· {KYC_LABEL[d.kind]} · {formatBytes(d.bytes)}</span> {d.verifiedAt ? <Badge tone="success">Checked</Badge> : null}</span>
                      <AdminForm action={removeKycDocument} submitLabel="Remove" pendingLabel="Removing…" variant="outline" compact hidden={{ documentRef: d.documentRef }} />
                    </li>
                  ))}
                  {loaded!.documents.length === 0 ? <li className="py-2.5 text-ink-500">Nothing uploaded yet.</li> : null}
                </ul>
                <div className="mt-4 rounded-(--radius-md) border border-dashed border-line-strong p-4">
                  <AdminForm action={uploadKycDocument} submitLabel="Upload" pendingLabel="Uploading…" compact>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="This is" name="kind" required><Select name="kind" defaultValue="GST_CERTIFICATE">{Object.entries(KYC_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
                      <Field label="File" name="document" required><Input name="document" type="file" required accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx" /></Field>
                    </div>
                  </AdminForm>
                </div>
              </>
            )}
          </section>

          <section className={STEP}>
            <h2 className="text-[17px] font-semibold">3. Submit</h2>
            {gaps.length > 0 ? <p className="mt-2 text-[14px] text-ink-700">Still needed: {gaps.join(", ")}.</p> : <p className="mt-2 text-[14px] text-success-700">Everything required is in.</p>}
            <div className="mt-4">
              <AdminForm action={submitOnboarding} submitLabel={account?.status === "INFO_REQUESTED" ? "Submit again" : "Submit application"} pendingLabel="Submitting…">
                <Checkbox name="declaration" required label="I confirm the details and documents are true and that I am authorised to apply for this company. I accept TechZoid's reseller terms, and understand that approval, pricing and credit are decided by TechZoid." />
              </AdminForm>
            </div>
          </section>
        </div>
      )}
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
