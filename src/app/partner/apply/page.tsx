import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Become a reseller", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STEPS: Array<[string, string]> = [
  ["Create an account", "Use your business email and your company name."],
  ["Tell us about your business", "Company registration, tax details, addresses, contacts, trade references and what you sell. It saves as a draft as you go."],
  ["Upload documents", "What we need depends on your country: in India a GST certificate and PAN card; elsewhere your company registration or trade licence and your signatory's ID (plus your tax registration certificate if you have a tax number). Other documents are optional."],
  ["We review and decide", "We may ask for more information. On approval you get your pricing tier and credit limit."],
  ["Add customers and order", "Place Microsoft subscription orders, follow each one, download invoices and manage renewals."],
];

export default async function ApplyPage() {
  const user = await getSessionUser();
  return (
    <div className="container-page py-12 lg:py-16">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-graphite-900">Resell Microsoft with TechZoid</h1>
        <p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed text-ink-700">
          For IT companies and system integrators in India and abroad who sell Microsoft cloud subscriptions to their own customers. Manage your customers, order subscriptions, track each order and keep your invoices and renewals in one place.
        </p>
        <ol className="mt-8 space-y-4">
          {STEPS.map(([title, body], index) => (
            <li key={title} className="flex gap-4 rounded-(--radius-lg) border border-line bg-white p-5">
              <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-graphite-900 text-[16px] font-semibold text-white">{index + 1}</span>
              <div><p className="font-semibold text-graphite-900">{title}</p><p className="mt-0.5 text-[16px] text-ink-600">{body}</p></div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          {user ? <ButtonLink href="/partner/onboarding">Continue your application</ButtonLink> : (
            <>
              <ButtonLink href="/register?next=/partner/onboarding">Create an account and apply</ButtonLink>
              <ButtonLink href="/login?next=/partner/onboarding" variant="outline">I already have an account</ButtonLink>
            </>
          )}
        </div>
        <p className="mt-4 text-[15px] text-ink-500">Approval, pricing and credit limits are decided by TechZoid for each applicant.</p>
      </div>
    </div>
  );
}
