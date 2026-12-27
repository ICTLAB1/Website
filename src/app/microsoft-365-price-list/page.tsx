import { getDisplayCurrency } from "@/lib/display-currency";
import { showInclusive, statesTaxSeparately } from "@/lib/price-display";
import { MicrosoftPriceNotice } from "@/components/marketing/microsoft-price-notice";
import { BUY_BUTTON_LABEL } from "@/lib/checkout";
import type { Metadata } from "next";
import Link from "next/link";

import { OwnerLink } from "@/components/marketing/owner-link";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { loadPlanRows, lastChange, type PlanRow } from "@/lib/catalogue/plan-prices";
import { formatMoney } from "@/lib/money";
import { JsonLd, absoluteUrl, buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { regionalMetadata } from "@/lib/regional-metadata";

/**
 * Every Microsoft 365 plan we sell, with its price, in one table.
 *
 * The page is the table. Each figure is read from the catalogue, so it cannot drift from the
 * product pages, and "Last updated" is the catalogue's own last change to these plans, not a date
 * typed here. A plan we list no price for says Get a quote.
 */
const TITLE = "Microsoft 365 Price List – Every Plan We Sell | TechZoid";
const DESCRIPTION =
  "The Microsoft 365 price list: every plan we sell with its yearly price per user excluding and including 18% GST, and a link to buy or get a quote.";

const indiaMetadata: Metadata = buildMetadata({
  title: TITLE,
  absoluteTitle: true,
  description: DESCRIPTION,
  finalDescription: true,
  path: "/microsoft-365-price-list",
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

/** In the order a buyer thinks of them: business, apps, enterprise, Office 365, home, add-on. */
const SLUGS = [
  "microsoft-365-business-basic",
  "microsoft-365-business-standard",
  "microsoft-365-business-premium",
  "microsoft-365-business-standard-with-copilot",
  "microsoft-365-business-premium-with-copilot",
  "microsoft-365-apps-for-business",
  "microsoft-365-apps-for-enterprise",
  "microsoft-365-e3",
  "microsoft-365-e5",
  "microsoft-365-e7",
  "microsoft-365-f3",
  "office-365-e1",
  "office-365-e3",
  "office-365-e5",
  "office-365-f3",
  "microsoft-365-personal",
  "microsoft-365-family",
  "microsoft-365-copilot",
] as const;

function Term({ row }: { row: PlanRow }) {
  return <>{row.priced ? (row.termName ?? "Annual") : "On quotation"}</>;
}

export default async function Microsoft365PriceListPage() {
  const display = await getDisplayCurrency();
  const inRupees = statesTaxSeparately(display);
  const rows = await loadPlanRows(SLUGS);
  const listed = SLUGS.map((slug) => rows.get(slug)).filter((row): row is PlanRow => Boolean(row));
  const updated = lastChange(listed);

  return (
    <div className="container-page pb-16">
      <MicrosoftPriceNotice contained={false} />
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Microsoft 365", href: "/microsoft-365" },
          { label: "Price list" },
        ]}
      />
      <header className="max-w-3xl">
        <h1 className="text-3xl leading-tight sm:text-[2.4rem]">Microsoft 365 price list: every plan we sell</h1>
        <OwnerLink path="/microsoft-365-price-list" className="mt-4" />
        <p className="mt-3 text-[17.5px] leading-relaxed text-ink-700">
          Every plan below is shown per user per year. To compare what the plans include, see{" "}
          <Link href="/microsoft-365-business-plans-and-pricing" className="text-accent-700 underline underline-offset-2">
            Compare Microsoft 365 Business plans
          </Link>
          .
        </p>
        {updated ? (
          <p className="mt-3 text-meta text-ink-500">
            Last updated <time dateTime={updated.toISOString().slice(0, 10)}>{formatDate(updated)}</time>
          </p>
        ) : null}
      </header>

      <div className="mt-8 overflow-x-auto rounded-(--radius-lg) border border-line">
        <table className="w-full min-w-[44rem] border-collapse text-left text-[15.5px]">
          <caption className="sr-only">Microsoft 365 plans with price per user per year, excluding and including GST</caption>
          <thead className="bg-surface-muted text-label font-semibold uppercase tracking-wide text-ink-500">
            <tr>
              <th scope="col" className="px-4 py-3">Plan</th>
              <th scope="col" className="px-4 py-3">Billing term</th>
              {inRupees ? (
                <>
                  <th scope="col" className="px-4 py-3">Price ex-GST</th>
                  <th scope="col" className="px-4 py-3">Price incl. GST</th>
                </>
              ) : (
                <th scope="col" className="px-4 py-3">Price</th>
              )}
              <th scope="col" className="px-4 py-3">Buy or quote</th>
            </tr>
          </thead>
          <tbody>
            {listed.map((row) => (
              <tr key={row.slug} className="border-t border-line">
                <th scope="row" className="px-4 py-3 font-semibold text-graphite-900">
                  <Link href={`/products/${row.slug}`} className="text-accent-700 underline underline-offset-2">
                    {row.name}
                  </Link>
                </th>
                <td className="px-4 py-3 text-ink-700">
                  <Term row={row} />
                </td>
                {inRupees ? (
                  <>
                    <td className="px-4 py-3 text-ink-800">{row.priced ? formatMoney(row.exGstMinor) : "Get a quote"}</td>
                    <td className="px-4 py-3 text-ink-800">{row.priced ? formatMoney(row.inclGstMinor) : "Get a quote"}</td>
                  </>
                ) : (
                  <td className="px-4 py-3 text-ink-800">{row.priced ? showInclusive(row.inclGstMinor, display) : "Get a quote"}</td>
                )}
                <td className="px-4 py-3">
                  {row.buyHref ? (
                    <Link
                      href={row.buyHref}
                      rel="nofollow"
                      prefetch={false}
                      className="font-medium text-accent-700 underline underline-offset-2"
                    >
                      {BUY_BUTTON_LABEL}
                    </Link>
                  ) : (
                    <Link href="/enquiry" rel="nofollow" className="font-medium text-accent-700 underline underline-offset-2">
                      Get a quote
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-5 max-w-3xl text-[16px] leading-relaxed text-ink-600">
        Prices are per user per year, and the GST-inclusive figure adds 18%. They are indicative and confirmed on a written quotation.
      </p>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Microsoft 365 price list for India",
          itemListElement: listed.map((row, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: absoluteUrl(`/products/${row.slug}`),
            name: row.name,
          })),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: TITLE,
          url: absoluteUrl("/microsoft-365-price-list"),
          ...(updated ? { dateModified: updated.toISOString().slice(0, 10) } : {}),
        }}
      />
    </div>
  );
}
