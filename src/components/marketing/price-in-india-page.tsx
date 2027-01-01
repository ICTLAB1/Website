import Link from "next/link";

import { QuickCallbackForm } from "@/components/enquiry/quick-callback-form";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { MicrosoftPriceNotice } from "@/components/marketing/microsoft-price-notice";
import { ApproxPriceMarker, PriceDisclaimer } from "@/components/pricing/price-disclaimer";
import { FaqList } from "@/components/ui/accordion";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { publicVariantWhere } from "@/lib/catalogue/audience";
import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import { PRICE_PAGES_UPDATED, type PricePage } from "@/lib/content/price-pages";
import { prisma } from "@/lib/db";
import { getDisplayCurrency } from "@/lib/display-currency";
import { effectivePriceMinor, formatMoney, gstAmountMinor } from "@/lib/money";
import { showPrice, statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { resolvePriceTokens } from "@/lib/price-tokens";
import { regionForRender } from "@/lib/region-server";
import { JsonLd, absoluteUrl } from "@/lib/seo";
import { formatDate } from "@/lib/utils";

/**
 * A "price in India" page: the licence options of one product, or the plans of one family, each with its price
 * read from the catalogue when the page renders (see `lib/content/price-pages.ts`).
 *
 * A quick enquiry (name, mobile, product) sits beside the opening so a visitor can ask for a price without
 * leaving the page, and the full quotation form closes it.
 */

type Option = {
  sku: string;
  name: string;
  termMonths: number | null;
  seats: number;
  listPriceMinor: number;
  salePriceMinor: number | null;
  gstRatePercent: number;
};

function OptionsTable({ options, display, quoteOnly }: { options: Option[]; display: PriceDisplay; quoteOnly: boolean }) {
  const separately = statesTaxSeparately(display);
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[30rem] border-collapse text-left text-[16px]">
        <thead>
          <tr className="border-b border-line-strong text-meta text-ink-600">
            <th scope="col" className="py-2 pr-4 font-semibold">Option</th>
            <th scope="col" className="py-2 pr-4 font-semibold">{separately ? "Price (excl. GST)" : "Price"}</th>
            {separately ? <th scope="col" className="py-2 font-semibold">Incl. 18% GST</th> : null}
          </tr>
        </thead>
        <tbody>
          {options.map((option) => {
            const price = effectivePriceMinor(option.listPriceMinor, option.salePriceMinor);
            const priced = !quoteOnly && price > 0;
            return (
              <tr key={option.sku} className="border-b border-line align-top">
                <th scope="row" className="py-3 pr-4 font-medium text-graphite-900">{option.name}</th>
                <td className="py-3 pr-4 text-graphite-900">
                  {priced ? (
                    <>
                      <span className="font-semibold">{showPrice(price, option.gstRatePercent, display)}</span> <ApproxPriceMarker />
                    </>
                  ) : (
                    <span className="font-semibold">Get today&apos;s price</span>
                  )}
                </td>
                {separately ? (
                  <td className="py-3 text-ink-700">
                    {priced ? formatMoney(price + gstAmountMinor(price, option.gstRatePercent)) : "On your quotation"}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export async function PriceInIndiaPage({ page }: { page: PricePage }) {
  const display = await getDisplayCurrency();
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
        select: { sku: true, name: true, termMonths: true, seats: true, listPriceMinor: true, salePriceMinor: true, gstRatePercent: true },
      },
    },
  });
  const bySlug = new Map(rows.map((row) => [row.slug, row]));
  const products = page.products.map((slug) => bySlug.get(slug)).filter((row): row is NonNullable<typeof row> => Boolean(row));

  /*
   * `{{from}}`: the lowest priced public option of the first product, worded from the catalogue's own option
   * name. A product with no price reads as a quotation, never as a number.
   */
  const lead = products[0];
  const priced = (lead?.variants ?? []).filter((option) => effectivePriceMinor(option.listPriceMinor, option.salePriceMinor) > 0);
  const lowest = priced.reduce<Option | undefined>(
    (best, option) =>
      !best || effectivePriceMinor(option.listPriceMinor, option.salePriceMinor) < effectivePriceMinor(best.listPriceMinor, best.salePriceMinor)
        ? option
        : best,
    undefined,
  );
  const from = lowest
    ? `Prices start at ${showPrice(effectivePriceMinor(lowest.listPriceMinor, lowest.salePriceMinor), lowest.gstRatePercent, display)}${page.unit ? ` ${page.unit}` : ""}${statesTaxSeparately(display) ? " excluding GST" : ""} (${lowest.name})`
    : "The price is quoted on request";

  const faqAnswers = await resolvePriceTokens(page.faqs.map((faq) => faq.answer.replace("{{from}}", from)));
  const faqs = page.faqs.map((faq, index) => ({ question: faq.question, answer: faqAnswers[index]! }));
  const url = absoluteUrl(`/${page.slug}`);
  const many = products.length > 1;

  return (
    <div className="container-page pb-16" data-product-name={lead?.name}>
      {page.microsoftNotice ? <MicrosoftPriceNotice contained={false} /> : null}
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: page.breadcrumb }]} />

      <div className="grid gap-8 rounded-(--radius-lg) bg-gradient-to-br from-sky-50 to-blue-100/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <header className="max-w-3xl">
          <h1 className="text-3xl leading-tight sm:text-[2.4rem]">{page.h1}</h1>
          <p className="mt-3 text-meta text-ink-500">
            Last updated <time dateTime={PRICE_PAGES_UPDATED}>{formatDate(new Date(PRICE_PAGES_UPDATED))}</time>
          </p>
          <p className="mt-4 text-[18.5px] leading-relaxed text-ink-700">{page.intro}</p>
          {lowest ? <p className="mt-4 text-[18.5px] font-semibold leading-relaxed text-graphite-900">{from}.</p> : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="#quote">Get a quotation</ButtonLink>
            {lead ? (
              <ButtonLink href={`/products/${lead.slug}`} variant="outline">
                Product details
              </ButtonLink>
            ) : null}
          </div>
        </header>
        <div className="rounded-(--radius-lg) bg-white p-5 shadow-sm">
          <h2 className="text-[1.15rem] font-bold text-graphite-900">Get the price on WhatsApp or a call back</h2>
          <p className="mb-4 mt-1 text-meta text-ink-600">Name, mobile number and product. That is all we ask.</p>
          <QuickCallbackForm />
        </div>
      </div>

      <section className="mt-12" aria-labelledby="options-heading">
        <h2 id="options-heading" className="text-[1.7rem] font-bold text-graphite-900">
          {many ? "The plans and what they include" : "Options and prices"}
        </h2>
        <div className={`mt-6 grid gap-5 ${many ? "md:grid-cols-2" : ""}`}>
          {products.map((product) => {
            const quoteOnly = isQuoteOnly(product);
            const options: Option[] = product.variants.length > 0 ? product.variants : [];
            return (
              <article key={product.slug} className="rounded-(--radius-lg) border border-line bg-white p-6">
                <h3 className="text-[1.2rem] font-bold text-graphite-900">{product.name}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-ink-600">{product.shortDescription}</p>
                {options.length > 0 ? (
                  many && quoteOnly ? (
                    <p className="mt-4 font-semibold text-graphite-900">Get today&apos;s price <span className="font-normal text-ink-600">· written quotation</span></p>
                  ) : (
                    <OptionsTable options={options} display={display} quoteOnly={quoteOnly} />
                  )
                ) : (
                  <p className="mt-4 font-semibold text-graphite-900">Get today&apos;s price</p>
                )}
                {product.features.length > 0 ? (
                  <ul className="mt-5 space-y-2 border-t border-line pt-4 text-[16px] leading-snug text-ink-700">
                    {product.features.slice(0, 7).map((feature) => (
                      <li key={feature} className="flex gap-2">
                        <span aria-hidden="true" className="mt-0.5 text-accent-700">✓</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-5">
                  <Link href={`/products/${product.slug}`} className="font-medium text-accent-700 underline underline-offset-2">
                    Full details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        <PriceDisclaimer display={display} uae={regionForRender() === "AE"} />
      </section>

      {page.sections.map((section) => (
        <section key={section.heading} className="mt-12 max-w-3xl">
          <h2 className="text-[1.5rem] font-bold text-graphite-900">{section.heading}</h2>
          <div className="prose-content mt-3 text-[17.5px]">
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      ))}

      <section id="faq" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="mb-6 text-[1.7rem] font-bold text-graphite-900">Frequently asked questions</h2>
        <FaqList url={url} items={faqs} />
      </section>

      <section className="mt-14 max-w-3xl">
        <h2 className="text-[1.3rem] font-bold text-graphite-900">Keep reading</h2>
        <ul className="prose-content mt-3 text-[17.5px]">
          {page.related.map((link) => (
            <li key={link.href}>
              <Link href={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>
      </section>

      <QuickEnquiry contained={false} subject={lead?.name ?? page.h1} source="price_page" heading="Get a quotation" />

      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebPage", name: page.h1, url, dateModified: PRICE_PAGES_UPDATED }} />
    </div>
  );
}
