import { regionForRender } from "@/lib/region-server";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { planPriceText, type PlanRow } from "@/lib/catalogue/plan-prices";
import { M365_BUYING_STEPS, M365_PLAN_ROWS } from "@/lib/content/m365-plans";

/**
 * The parts of the Microsoft 365 plans-and-prices page that the other plans pages do not have:
 * one comparison table of every plan we sell, the Office 2024 question, and how buying works.
 *
 * The price column is read from the catalogue; the other columns are plan facts written down in
 * `lib/content/m365-plans`, each checked against Microsoft Learn.
 */
export function M365ComparisonTable({ rows, display }: { rows: Map<string, PlanRow>; display?: PriceDisplay }) {
  const shown = M365_PLAN_ROWS.filter((plan) => rows.has(plan.slug));
  return (
    <section aria-labelledby="plan-table" className="mt-12">
      <h2 id="plan-table" className="text-[1.7rem] font-bold text-graphite-900">
        Microsoft 365 plans compared
      </h2>
      <p className="mt-1 max-w-3xl text-[16.5px] text-ink-600">
        Every plan we sell, with what it includes. Prices are per user, excluding GST first and including 18% GST in brackets.
      </p>
      <div className="mt-5 overflow-x-auto rounded-(--radius-lg) border border-line">
        <table className="w-full min-w-[60rem] border-collapse text-left text-[15px]">
          <thead className="bg-surface-muted text-label font-semibold uppercase tracking-wide text-ink-500">
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-surface-muted px-4 py-3">Plan</th>
              <th scope="col" className="px-4 py-3">{statesTaxSeparately(display) ? "Price /user/year + GST" : "Price /user/year"}</th>
              <th scope="col" className="px-4 py-3">Desktop apps</th>
              <th scope="col" className="px-4 py-3">Business email</th>
              <th scope="col" className="px-4 py-3">Teams</th>
              <th scope="col" className="px-4 py-3">OneDrive</th>
              <th scope="col" className="px-4 py-3">User limit</th>
              <th scope="col" className="px-4 py-3">Best for</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((plan) => {
              const row = rows.get(plan.slug)!;
              return (
                <tr key={plan.slug} className="border-t border-line align-top">
                  <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3 font-semibold text-graphite-900">
                    <Link href={`/products/${plan.slug}`} className="text-accent-700 underline underline-offset-2">
                      {row.name}
                    </Link>
                  </th>
                  <td className="px-4 py-3 text-ink-800">{planPriceText(row, display)}</td>
                  <td className="px-4 py-3 text-ink-700">{plan.desktop}</td>
                  <td className="px-4 py-3 text-ink-700">{plan.email}</td>
                  <td className="px-4 py-3 text-ink-700">{plan.teams}</td>
                  <td className="px-4 py-3 text-ink-700">{plan.onedrive}</td>
                  <td className="px-4 py-3 text-ink-700">{plan.limit}</td>
                  <td className="px-4 py-3 text-ink-700">{plan.bestFor}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-3xl text-[15px] text-ink-600">
        Prices are indicative and confirmed on a written quotation. Where we do not list a price the row says Get a quote.
        {regionForRender() === "AE" ? null : (
          <>
            {" "}
            <Link href="/microsoft-365-price-list" className="text-accent-700 underline underline-offset-2">
              See the Microsoft 365 price list
            </Link>{" "}
            for every plan in one table.
          </>
        )}
      </p>
    </section>
  );
}

export function M365Extras() {
  return (
    <>
      <section aria-labelledby="business-vs-enterprise" className="mt-16 max-w-3xl">
        <h2 id="business-vs-enterprise" className="text-[1.7rem] font-bold text-graphite-900">
          Microsoft 365 Business or Enterprise?
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-700">
          The Business plans on this page are for organisations of up to 300 users. The Enterprise plans, such as E3 and E5, have no seat
          limit and add the identity, security and compliance tools that larger organisations use. If you will pass 300 users, or regulation
          calls for those tools, compare our{" "}
          <Link href="/microsoft-365-enterprise-plans-and-pricing" className="text-accent-700 underline underline-offset-2">
            Microsoft 365 enterprise plans and pricing
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="office-2024" className="mt-16 max-w-3xl">
        <h2 id="office-2024" className="text-[1.7rem] font-bold text-graphite-900">
          Microsoft 365 or Office 2024 (one-time purchase)?
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-700">
          Microsoft 365 is a subscription: you pay each year for as long as you use it, and the apps keep receiving new features. Office 2024
          is bought once for a fixed version. It suits a few machines that need only the desktop apps, with no hosted email, Teams or
          cloud storage around them. Our{" "}
          <Link href="/blog/microsoft-office-ltsc-2024-vs-microsoft-365" className="text-accent-700 underline underline-offset-2">
            guide to Office LTSC 2024 versus Microsoft 365
          </Link>{" "}
          works through the cost over time and which businesses should choose which.
        </p>
      </section>

      <section aria-labelledby="how-buying-works" className="mt-16 max-w-4xl">
        <h2 id="how-buying-works" className="text-[1.7rem] font-bold text-graphite-900">
          How buying Microsoft 365 from TechZoid works
        </h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2">
          {M365_BUYING_STEPS.map((step, index) => (
            <li key={step.heading} className="rounded-(--radius-lg) border border-line bg-white p-5">
              <h3 className="text-[16.5px] font-semibold text-graphite-900">
                <span className="mr-2 text-accent-700">{index + 1}.</span>
                {step.heading}
              </h3>
              <p className="mt-2 text-[16px] leading-relaxed text-ink-600">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <ButtonLink href="/enquiry">Get a quotation</ButtonLink>
        </div>
      </section>
    </>
  );
}

const THREE = [
  { slug: "microsoft-365-business-basic", short: "Business Basic", desktop: "No", device: "No" },
  { slug: "microsoft-365-business-standard", short: "Business Standard", desktop: "Yes", device: "No" },
  { slug: "microsoft-365-business-premium", short: "Business Premium", desktop: "Yes", device: "Yes" },
] as const;

/**
 * Basic, Standard and Premium side by side, for the Basic and Standard product pages.
 * The price row comes from the catalogue; the rest is the same plan facts as the plans page.
 */
export function M365ThreePlanTable({ rows, current, display }: { rows: Map<string, PlanRow>; current: string; display?: PriceDisplay }) {
  return (
    <section aria-labelledby="three-plans" className="mt-10 max-w-4xl">
      <h2 id="three-plans" className="text-[1.5rem] font-bold text-graphite-900">
        Business Basic, Standard and Premium compared
      </h2>
      <div className="mt-4 overflow-x-auto rounded-(--radius-lg) border border-line">
        <table className="w-full min-w-[36rem] border-collapse text-left text-[15px]">
          <thead className="bg-surface-muted text-label font-semibold uppercase tracking-wide text-ink-500">
            <tr>
              <th scope="col" className="px-4 py-3"><span className="sr-only">What you get</span></th>
              {THREE.map((plan) => (
                <th key={plan.slug} scope="col" className={`px-4 py-3 ${plan.slug === current ? "text-graphite-900" : ""}`}>
                  {plan.slug === current ? plan.short : <Link href={`/products/${plan.slug}`} className="text-accent-700 underline underline-offset-2">{plan.short}</Link>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-ink-700">
            <tr className="border-t border-line">
              <th scope="row" className="px-4 py-3 font-medium text-graphite-900">Installed desktop Office apps</th>
              {THREE.map((plan) => <td key={plan.slug} className="px-4 py-3">{plan.desktop}</td>)}
            </tr>
            <tr className="border-t border-line">
              <th scope="row" className="px-4 py-3 font-medium text-graphite-900">Business email, Teams, 1 TB OneDrive</th>
              {THREE.map((plan) => <td key={plan.slug} className="px-4 py-3">Yes</td>)}
            </tr>
            <tr className="border-t border-line">
              <th scope="row" className="px-4 py-3 font-medium text-graphite-900">Device management and advanced threat protection</th>
              {THREE.map((plan) => <td key={plan.slug} className="px-4 py-3">{plan.device}</td>)}
            </tr>
            <tr className="border-t border-line">
              <th scope="row" className="px-4 py-3 font-medium text-graphite-900">{statesTaxSeparately(display) ? "Price /user/year + GST" : "Price /user/year"}</th>
              {THREE.map((plan) => <td key={plan.slug} className="px-4 py-3 text-ink-800">{planPriceText(rows.get(plan.slug), display)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[16px] leading-relaxed text-ink-600">
        Read the full{" "}
        <Link href="/blog/microsoft-365-business-basic-vs-standard-vs-premium" className="text-accent-700 underline underline-offset-2">
          Basic vs Standard vs Premium comparison
        </Link>
        , or see{" "}
        <Link href="/microsoft-365-business-plans-and-pricing" className="text-accent-700 underline underline-offset-2">
          Compare Microsoft 365 Business plans
        </Link>{" "}
        for every plan we sell.
      </p>
    </section>
  );
}
