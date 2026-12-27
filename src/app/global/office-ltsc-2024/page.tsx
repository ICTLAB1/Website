import type { Metadata } from "next";

import { GlobalEnquiryForm } from "@/components/enquiry/global-enquiry-form";
import { TrustBar } from "@/components/layout/trust-bar";
import { FaqList } from "@/components/ui/accordion";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { headlineVariant } from "@/lib/catalogue/headline-price";
import { toDisplay } from "@/lib/currency";
import { DEFAULT_GST_RATE, effectivePriceMinor, formatMoney } from "@/lib/money";
import { whatsappHref } from "@/lib/product-context";
import { getProductsBySlugs } from "@/lib/queries/catalogue";
import { JsonLd, absoluteUrl, buildMetadata } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { regionalMetadata } from "@/lib/regional-metadata";

/**
 * Office LTSC 2024 for buyers outside India, priced in US dollars.
 *
 * The landing page for the US Google Ads campaign. Office LTSC is a one-time volume licence:
 * buyers compare suppliers on price, so the page shows an approximate dollar price per device
 * for each edition, taken from the same catalogue prices and dollar rate as the rest of the
 * site, and says plainly that the written quotation fixes the final figure.
 *
 * Like `/global`, it carries no Indian tax or government-procurement wording (see
 * `isInternationalPath`, which also keeps the footer and contact bar international here).
 */

const PATH = "/global/office-ltsc-2024";
const TITLE = "Office LTSC 2024 Volume Licenses, Priced in USD | TechZoid";
const DESCRIPTION =
  "Genuine Office LTSC Professional Plus 2024 and Standard 2024 volume licenses from a Microsoft Solutions Partner. Approximate USD prices, fast written quotes.";

const base = buildMetadata({
  title: TITLE,
  absoluteTitle: true,
  description: DESCRIPTION,
  finalDescription: true,
  path: PATH,
});

const indiaMetadata: Metadata = {
  ...base,
  title: { absolute: TITLE },
  openGraph: { ...base.openGraph, title: TITLE },
  twitter: { ...base.twitter, title: TITLE },
};

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

const EDITIONS = [
  {
    slug: "microsoft-office-ltsc-professional-plus-2024",
    name: "Office LTSC Professional Plus 2024",
    apps: "Word, Excel, PowerPoint, Outlook, OneNote, Access",
  },
  {
    slug: "microsoft-office-ltsc-standard-2024",
    name: "Office LTSC Standard 2024",
    apps: "Word, Excel, PowerPoint, Outlook, OneNote",
  },
] as const;

const POINTS = [
  "One-time purchase per device. No monthly subscription.",
  "Volume activation (KMS or MAK) for managed fleets.",
  "Genuine licences through official Microsoft partner programmes.",
  "Deployment help and licence records from one team.",
];

const FAQS = [
  {
    question: "Are these prices final?",
    answer:
      "They are approximate, per device, in US dollars. Actual prices may differ with quantity, exchange rate and Microsoft price changes. Your written quotation fixes the final amount.",
  },
  {
    question: "What is the difference between Office LTSC 2024 and Microsoft 365?",
    answer:
      "Office LTSC 2024 is a one-time licence for a fixed version of the desktop apps, licensed per device, with no cloud services or feature updates. Microsoft 365 is a per-user subscription with email, Teams, OneDrive and continuously updated apps. We supply both and can quote either.",
  },
  {
    question: "Do you sell to businesses in the United States?",
    answer: "Yes. We supply businesses and resellers outside India through our UAE office and our India entity, depending on your country.",
  },
  {
    question: "Can I contact you by email instead of phone?",
    answer: "Yes. Use the quote form or email our sales team, and we reply in writing within one working day.",
  },
  {
    question: "Is there a minimum quantity?",
    answer: "Office LTSC is sold under volume licensing. Tell us how many devices you need and we confirm the options in the quotation.",
  },
];

export default async function OfficeLtscGlobalPage() {
  const config = await getSiteConfig();
  const wa = whatsappHref(config.phone.sales, "Office LTSC 2024 licences", PATH);
  const url = absoluteUrl(PATH);
  const products = await getProductsBySlugs(EDITIONS.map((edition) => edition.slug));

  const editions = EDITIONS.map((edition) => {
    const product = products.find((row) => row.slug === edition.slug);
    const variant = product ? headlineVariant(product.variants) : undefined;
    let price: string | null = null;
    if (variant) {
      const view = toDisplay(
        effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor),
        "gstRatePercent" in variant ? Number(variant.gstRatePercent) : DEFAULT_GST_RATE,
        "USD",
        config.rates,
      );
      // No dollar rate set means no honest dollar figure: show the quote line instead.
      if (view.currency === "USD") price = formatMoney(view.amountMinor, "USD");
    }
    return { ...edition, price };
  });

  return (
    <>
      <section className="bg-career-navy-dark text-white">
        <div className="container-page py-12 sm:py-16 lg:py-20">
          <p className="text-label font-semibold uppercase tracking-[0.14em] text-accent-300">Prices in US dollars</p>
          <h1 className="mt-3 max-w-3xl text-3xl leading-tight text-white sm:text-[2.6rem]">
            Office LTSC 2024 volume licenses for your business
          </h1>
          <p className="mt-5 max-w-2xl text-[17.5px] leading-relaxed text-graphite-100 sm:text-[18.5px]">
            Genuine Office LTSC Professional Plus 2024 and Standard 2024 from a Microsoft Solutions Partner. Pay once per
            device, with a written quote within one working day.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="#quote" size="lg">
              Get a USD quote
            </ButtonLink>
            {wa ? (
              <ButtonLink href={wa} size="lg" variant="onDark" target="_blank" rel="noopener noreferrer">
                WhatsApp us
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </section>

      <TrustBar only={{ badges: ["microsoft"], standards: [/27001/] }} />

      <section aria-labelledby="editions" className="container-page pt-14">
        <SectionHeader
          as="h2"
          title="Editions and prices"
          description="Approximate price per device, one-time, in USD. Actual prices may differ; your written quotation fixes the final amount."
        />
        <div className="grid gap-4 md:grid-cols-2">
          {editions.map((edition) => (
            <div key={edition.slug} className="rounded-(--radius-lg) border border-line bg-white p-6 sm:p-7">
              <h3 className="text-[1.3rem] font-semibold text-graphite-900">{edition.name}</h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-600">{edition.apps}</p>
              {edition.price ? (
                <p className="mt-5">
                  <span className="text-[0.95rem] text-ink-600">from approx. </span>
                  <span className="text-[1.9rem] font-bold text-graphite-900">{edition.price}</span>
                  <span className="text-[0.95rem] text-ink-600"> per device, one-time</span>
                </p>
              ) : (
                <p className="mt-5 text-label font-semibold uppercase tracking-[0.12em] text-accent-700">Price on quote</p>
              )}
              <ButtonLink href="#quote" className="mt-5">
                Quote this edition
              </ButtonLink>
            </div>
          ))}
        </div>
        <ul className="mt-6 grid gap-2 text-[16px] leading-relaxed text-ink-700 sm:grid-cols-2">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-2">
              <span aria-hidden="true" className="text-accent-700">
                ✓
              </span>
              {point}
            </li>
          ))}
        </ul>
      </section>

      <section id="quote" aria-labelledby="quote-heading" className="container-page scroll-mt-32 py-14 lg:py-16">
        <div className="rounded-(--radius-lg) border border-line bg-surface-muted p-5 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-12">
            <div>
              <h2 id="quote-heading" className="text-section">
                Get a USD quote
              </h2>
              <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">
                Tell us the edition and how many devices. We reply within one working day with a written quotation in
                US dollars. Nothing is ordered or charged by sending this.
              </p>
              {config.email.sales ? (
                <p className="mt-5 text-[16.5px] leading-relaxed text-ink-600">
                  Prefer email?{" "}
                  <a
                    href={`mailto:${config.email.sales}`}
                    className="font-medium text-accent-700 underline underline-offset-2"
                  >
                    {config.email.sales}
                  </a>
                </p>
              ) : null}
              {wa ? (
                <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">
                  Prefer to chat?{" "}
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-accent-700 underline underline-offset-2"
                  >
                    WhatsApp us
                  </a>
                </p>
              ) : null}
            </div>
            <div className="rounded-(--radius-md) border border-line bg-white p-5 sm:p-6">
              <GlobalEnquiryForm />
            </div>
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-heading" className="container-page max-w-3xl pb-4">
        <h2 id="faq-heading" className="mb-6 text-[1.6rem] font-bold text-graphite-900">
          Frequently asked questions
        </h2>
        <FaqList url={url} items={FAQS} />
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: TITLE,
          url,
          description: DESCRIPTION,
          inLanguage: "en",
          about: { "@type": "Organization", name: config.entityName },
        }}
      />
    </>
  );
}
