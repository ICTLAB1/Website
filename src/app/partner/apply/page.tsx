import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminForm } from "@/components/admin/admin-form";
import { ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import { applyAsReseller } from "@/app/partner/actions";
import { requireUser } from "@/lib/auth/guards";
import { resellerForCompany } from "@/lib/reseller/service";

export const metadata: Metadata = { title: "Apply to resell", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ApplyPage() {
  const user = await requireUser("/partner/apply");
  if (await resellerForCompany(user.companyId)) redirect("/partner");

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-xl rounded-(--radius-lg) border border-line bg-white p-8">
        <h1 className="text-2xl font-bold text-graphite-900">Apply to resell Microsoft</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-600">
          Resellers add their own customers and place Microsoft subscription orders here. TechZoid reviews each application and sets your pricing tier and credit limit.
        </p>
        {!user.companyId ? (
          <div className="mt-6">
            <p className="text-[14px] text-ink-700">Your account needs a company before you can apply.</p>
            <div className="mt-4"><ButtonLink href="/account/company">Add your company</ButtonLink></div>
          </div>
        ) : (
          <div className="mt-6">
            <AdminForm action={applyAsReseller} submitLabel="Submit application" pendingLabel="Submitting…">
              <Field label="Your name" name="contactName" required><Input name="contactName" required defaultValue={user.name ?? ""} maxLength={120} /></Field>
              <Field label="Email" name="contactEmail" required><Input name="contactEmail" type="email" required defaultValue={user.email} maxLength={200} /></Field>
              <Field label="Phone" name="contactPhone"><Input name="contactPhone" maxLength={40} /></Field>
              <Field label="About your business" name="businessNote" hint="Who you sell to and roughly how many seats."><Textarea name="businessNote" rows={4} maxLength={1500} /></Field>
              <Checkbox name="declaration" required label="I confirm the details above are correct and that I am authorised to apply for my company." />
            </AdminForm>
          </div>
        )}
      </div>
    </div>
  );
}
