import Link from "next/link";

import { GetThisPlan } from "@/components/enquiry/get-this-plan";
import { MicrosoftPriceNotice } from "@/components/marketing/microsoft-price-notice";
import {
  ApproxPriceMarker,
  PriceDisclaimer,
} from "@/components/pricing/price-disclaimer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { publicVariantWhere } from "@/lib/catalogue/audience";
import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import {
  COMPARISONS_UPDATED,
  type Comparison,
} from "@/lib/content/comparisons";
import { prisma } from "@/lib/db";
import { getDisplayCurrency } from "@/lib/display-currency";
import { effectivePriceMinor, formatMoney, gstAmountMinor } from "@/lib/money";
import { showPrice, statesTaxSeparately } from "@/lib/price-display";
import { formatDate } from "@/lib/utils";

/**
 * Plans side by side. Every figure is read from the catalogue when the page renders; a plan with no price shows
 * "Get today's price". Each column ends with "Get this plan", which opens the quick enquiry with that plan filled in.
 */
export async function ComparisonPage({ page }: { page: Comparison }) {
  const display = await getDisplayCurrency();
  const separately = statesTaxSeparately(display);
  const rows = await prisma.product.findMany({
    where: { slug: { in: page.products }, status: "ACTIVE", deletedAt: null },
    select: {
      slug: true,
      name: true,
      shortDescription: true,
      features: true,
      variants: {
        where: publicVariantWhere,
        orderBy: [{ isDefault: "desc" }, { listPriceMinor: "asc" }],
        select: {
          sku: true,
          name: true,
          listPriceMinor: true,
          salePriceMinor: true,
          gstRatePercent: true,
        },
      },
    },
  });
  const bySlug = new Map(rows.map((row) => [row.slug, row]));
  const columns = page.products
    .map((slug) => bySlug.get(slug))
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const cells = columns.map((product) => {
    const quoteOnly = isQuoteOnly(product);
    const priced = product.variants.filter(
      (v) => effectivePriceMinor(v.listPriceMinor, v.salePriceMinor) > 0,
    );
    const lowest = quoteOnly
      ? undefined
      : priced.reduce<(typeof priced)[number] | undefined>(
          (best, v) =>
            !best ||
            effectivePriceMinor(v.listPriceMinor, v.salePriceMinor) <
              effectivePriceMinor(best.listPriceMinor, best.salePriceMinor)
              ? v
              : best,
          undefined,
        );
    const price = lowest
      ? effectivePriceMinor(lowest.listPriceMinor, lowest.salePriceMinor)
      : 0;
    return { product, lowest, price };
  });

  if (columns.length === 0) return null;

  return (
    <div className="container-page pb-16">
      {page.microsoftNotice ? <MicrosoftPriceNotice contained={false} /> : null}
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: page.h1 },
        ]}
      />
      <header className="max-w-3xl">
        <h1 className="text-3xl leading-tight sm:text-[2.4rem]">{page.h1}</h1>
        <p className="mt-3 text-meta text-ink-500">
          Last updated{" "}
          <time dateTime={COMPARISONS_UPDATED}>
            {formatDate(new Date(COMPARISONS_UPDATED))}
          </time>
        </p>
        <p className="mt-4 text-[18.5px] leading-relaxed text-ink-700">
          {page.intro}
        </p>
      </header>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[40rem] table-fixed border-collapse text-left text-[16px]">
          <caption className="sr-only">{page.h1}</caption>
          <thead>
            <tr className="border-b border-line-strong">
              <td className="w-36 py-3 pr-3" />
              {cells.map(({ product }) => (
                <th
                  key={product.slug}
                  scope="col"
                  className="px-3 py-3 align-bottom text-[1.05rem] font-bold text-graphite-900"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="hover:underline"
                  >
                    {product.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line align-top">
              <th
                scope="row"
                className="py-3 pr-3 text-meta font-semibold text-ink-600"
              >
                {separately ? "Price (excl. GST)" : "Price"}
              </th>
              {cells.map(({ product, lowest, price }) => (
                <td
                  key={product.slug}
                  className="px-3 py-3 font-semibold text-graphite-900"
                >
                  {lowest && price > 0 ? (
                    <>
                      {showPrice(price, lowest.gstRatePercent, display)}{" "}
                      <ApproxPriceMarker />
                      <span className="block text-[13.5px] font-normal text-ink-600">
                        {lowest.name}
                      </span>
                    </>
                  ) : (
                    "Get today's price"
                  )}
                </td>
              ))}
            </tr>
            {separately ? (
              <tr className="border-b border-line align-top">
                <th
                  scope="row"
                  className="py-3 pr-3 text-meta font-semibold text-ink-600"
                >
                  Incl. 18% GST
                </th>
                {cells.map(({ product, lowest, price }) => (
                  <td key={product.slug} className="px-3 py-3 text-ink-700">
                    {lowest && price > 0
                      ? formatMoney(
                          price + gstAmountMinor(price, lowest.gstRatePercent),
                        )
                      : "On your quotation"}
                  </td>
                ))}
              </tr>
            ) : null}
            <tr className="border-b border-line align-top">
              <th
                scope="row"
                className="py-3 pr-3 text-meta font-semibold text-ink-600"
              >
                What it is
              </th>
              {cells.map(({ product }) => (
                <td key={product.slug} className="px-3 py-3 text-ink-700">
                  {product.shortDescription}
                </td>
              ))}
            </tr>
            <tr className="border-b border-line align-top">
              <th
                scope="row"
                className="py-3 pr-3 text-meta font-semibold text-ink-600"
              >
                Listed features
              </th>
              {cells.map(({ product }) => (
                <td key={product.slug} className="px-3 py-3 text-ink-700">
                  {product.features.length > 0 ? (
                    <ul className="space-y-1">
                      {product.features.slice(0, 8).map((feature) => (
                        <li key={feature} className="flex gap-1.5">
                          <span aria-hidden="true" className="text-accent-700">
                            ✓
                          </span>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-ink-500">
                      Ask us for the full list
                    </span>
                  )}
                </td>
              ))}
            </tr>
            <tr className="align-top">
              <td className="py-4 pr-3" />
              {cells.map(({ product }) => (
                <td key={product.slug} className="px-3 py-4">
                  <GetThisPlan product={product.name} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-2">
        <PriceDisclaimer />
      </div>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-[1.4rem] font-bold text-graphite-900">
          How to choose
        </h2>
        {page.choosing.map((line) => (
          <p
            key={line}
            className="mt-3 text-[17px] leading-relaxed text-ink-700"
          >
            {line}
          </p>
        ))}
        {page.related.length > 0 ? (
          <ul className="mt-4 list-disc space-y-1 pl-5 text-[16.5px]">
            {page.related.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-accent-700 underline underline-offset-2"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
