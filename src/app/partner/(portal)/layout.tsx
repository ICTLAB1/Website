import type { Metadata } from "next";

import { PartnerNav } from "@/components/layout/partner-nav";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { formatMoney } from "@/lib/money";
import { creditSummary, resellerForCompany } from "@/lib/reseller/service";

export const metadata: Metadata = {
  title: { default: "Partner portal", template: "%s | Partner portal" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Every page under /partner except the application form passes through here.
 * It resolves the reseller from the signed-in user's company; a visitor with no
 * approved reseller account sees where they stand, not the portal.
 */
export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/partner");
  const account = await resellerForCompany(user.companyId);

  if (!account) {
    return (
      <Notice title="Become a reseller" body="Apply to resell Microsoft cloud subscriptions through TechZoid. You will manage your own customers and place orders here.">
        <ButtonLink href="/partner/apply">Apply now</ButtonLink>
      </Notice>
    );
  }
  if (account.status === "APPLIED") {
    return <Notice title="Your application is under review" body="We will email you as soon as it has been decided. There is nothing more you need to do." />;
  }
  if (account.status === "REJECTED") {
    return <Notice title="Application not approved" body={account.decisionNote || "We are not able to approve your application at this time. Please contact us if you would like to discuss it."} />;
  }

  const credit = await creditSummary(account);
  return (
    <div className="container-page py-10 lg:py-14">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-graphite-900">Partner portal</h1>
          <p className="mt-1 text-[15px] text-ink-600">
            {account.company.name}
            {account.tier ? <> · {account.tier.name} tier</> : null}
          </p>
        </div>
        <dl className="flex gap-6 text-right text-[13px]">
          <div>
            <dt className="text-ink-500">Credit available</dt>
            <dd className="text-[18px] font-semibold tabular-nums text-graphite-900">{formatMoney(credit.availableMinor)}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Outstanding</dt>
            <dd className="text-[18px] font-semibold tabular-nums text-graphite-900">{formatMoney(credit.usedMinor)}</dd>
          </div>
        </dl>
      </header>
      {account.status === "SUSPENDED" ? (
        <p role="status" className="mb-5 rounded-(--radius-md) border border-warning-200 bg-warning-50 px-4 py-3 text-[14px] text-warning-800">
          Your account is suspended. You can view your records but cannot place orders. Please contact TechZoid.
        </p>
      ) : null}
      <PartnerNav />
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Notice({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-xl rounded-(--radius-lg) border border-line bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-graphite-900">{title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-600">{body}</p>
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </div>
  );
}
