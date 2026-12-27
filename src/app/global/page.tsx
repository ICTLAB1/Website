import type { Metadata } from "next";

import { GlobalEnquiryForm } from "@/components/enquiry/global-enquiry-form";
import { PartnerCtaButton } from "@/components/marketing/partner-cta-button";
import { TrustBar } from "@/components/layout/trust-bar";
import { FaqList } from "@/components/ui/accordion";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { whatsappHref } from "@/lib/product-context";
import { JsonLd, absoluteUrl, buildMetadata } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { regionalMetadata } from "@/lib/regional-metadata";

/**
 * The page a Google Ads click from outside India lands on.
 *
 * One job: turn an overseas buyer or reseller into a quote request. So it states what is
 * supplied and to whom, shows the evidence that the supplier is real, and puts the form on
 * the page rather than behind a link. It shows no price in any currency, no Indian tax
 * wording and no Indian government-procurement wording: a visitor from Lagos or London has
 * no use for them and a price in rupees would read as a different shop.
 *
 * The form is the same requirement form every other page uses, so the lead arrives the same
 * way (see `GlobalEnquiryForm`).
 */

const TITLE = "Microsoft, Adobe & Autodesk Licensing Worldwide | TechZoid";
const DESCRIPTION =
  "Genuine Microsoft, Adobe and Autodesk licences for businesses worldwide, with deployment and renewals from offices in India and the UAE. Get a quote.";

const base = buildMetadata({
  title: TITLE,
  absoluteTitle: true,
  description: DESCRIPTION,
  // Used as written: the usual tail ("Supplied in India with a GST invoice…") is the wrong thing to say here.
  finalDescription: true,
  path: "/global",
});

/*
 * The title is the one the brief gives, in full. `buildMetadata` fits titles to sixty characters,
 * which would cut "TechZoid Technologies" down to "TechZoid"; this one is deliberately longer.
 */
const indiaMetadata: Metadata = {
  ...base,
  title: { absolute: TITLE },
  openGraph: { ...base.openGraph, title: TITLE },
  twitter: { ...base.twitter, title: TITLE },
};

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

/**
 * The one line under each region. Wording to be confirmed by the business before this
 * goes in front of paid traffic: it makes a statement about which entity invoices whom.
 */
const REGION_LINE = "Quotes in USD or AED. Invoicing from our UAE or India entity, depending on your country.";

const REGIONS = [
  { name: "GCC", countries: "UAE, Saudi Arabia, Qatar, Oman, Kuwait, Bahrain" },
  { name: "Africa", countries: "Nigeria, Kenya, South Africa, Ghana, Egypt and more" },
  { name: "Europe & UK", countries: "United Kingdom, Ireland, Germany, France, the Netherlands and more" },
  { name: "North America & Australia", countries: "United States, Canada, Australia" },
] as const;

const SUPPLY = [
  {
    name: "Microsoft",
    items: [
      "Microsoft 365 Business Basic, Standard and Premium",
      "Microsoft 365 E3 and E5",
      "Office LTSC Professional Plus 2024 and Standard 2024",
      "Windows Server",
      "SQL Server",
    ],
  },
  {
    name: "Adobe",
    items: ["Creative Cloud for Teams", "Acrobat Pro", "Single apps (VIP)"],
  },
  {
    name: "Autodesk",
    items: ["AutoCAD", "AutoCAD LT", "Revit", "AEC Collection", "Fusion", "Inventor"],
  },
] as const;

const FAQS = [
  {
    question: "Do you sell outside India?",
    answer: "Yes, through our UAE office and our India entity, depending on your country.",
  },
  {
    question: "Which currency will I be quoted in?",
    answer: "USD or AED.",
  },
  {
    question: "Are the licences genuine?",
    answer: "Yes. They are sourced through official partner programmes.",
  },
  {
    question: "Do you supply Office LTSC 2024 as well as Microsoft 365?",
    answer:
      "Yes. Office LTSC Professional Plus 2024 and Office LTSC Standard 2024 are one-time volume licences; Microsoft 365 is a subscription. Tell us your user count and we quote either, or both.",
  },
  {
    question: "Can I contact you by email instead of phone?",
    answer: "Yes. Use the quote form or email our sales team, and we reply in writing within one working day.",
  },
  {
    question: "How fast is the quote?",
    answer: "Within one working day.",
  },
];

export default async function GlobalPage() {
  const config = await getSiteConfig();
  const wa = whatsappHref(config.phone.sales, "Microsoft, Adobe and Autodesk licences", "/global");
  const url = absoluteUrl("/global");

  return (
    <>
      {/* The opening. */}
      <section className="bg-career-navy-dark text-white">
        <div className="container-page py-12 sm:py-16 lg:py-20">
          <h1 className="max-w-3xl text-3xl leading-tight text-white sm:text-[2.6rem]">
            Genuine Microsoft, Adobe and Autodesk licences for businesses worldwide
          </h1>
          <p className="mt-5 max-w-2xl text-[17.5px] leading-relaxed text-graphite-100 sm:text-[18.5px]">
            Microsoft 365, Office LTSC 2024 and more. Licensing, deployment and renewals from a Microsoft Solutions Partner and Adobe Certified Reseller, with
            offices in India and the UAE (Ajman Free Zone).
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="#quote" size="lg">
              Get a quote
            </ButtonLink>
            {wa ? (
              <ButtonLink href={wa} size="lg" variant="onDark" target="_blank" rel="noopener noreferrer">
                WhatsApp us
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </section>

      {/* Evidence, directly under the opening: the same badges and seal as the rest of the site. */}
      <TrustBar only={{ badges: ["microsoft", "adobe"], standards: [/27001/] }} />

      <section aria-labelledby="regions" className="container-page pt-14">
        <SectionHeader
          as="h2"
          title="Where we supply"
          description="Businesses and resellers in the Gulf, Africa, Europe, North America and Australia."
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {REGIONS.map((region) => (
            <li key={region.name} className="rounded-(--radius-lg) border border-line bg-white p-5">
              <h3 className="text-[1.15rem] font-semibold text-graphite-900">{region.name}</h3>
              <p className="mt-1 text-[15px] text-ink-600">{region.countries}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-700">{REGION_LINE}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="supply" className="container-page pt-14">
        <SectionHeader as="h2" title="What we supply" description="Price on quote. We reply with a written quotation." />
        <div className="grid gap-4 md:grid-cols-3">
          {SUPPLY.map((brand) => (
            <div key={brand.name} className="rounded-(--radius-lg) border border-line bg-surface-muted p-5 sm:p-6">
              <h3 className="text-[1.25rem] font-semibold text-graphite-900">{brand.name}</h3>
              <ul className="mt-3 space-y-1.5 text-[16px] leading-snug text-ink-700">
                {brand.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="mt-4 text-label font-semibold uppercase tracking-[0.12em] text-accent-700">Price on quote</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="partners" className="container-page pt-14">
        <div className="rounded-(--radius-lg) border border-line bg-white p-6 sm:p-8 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10">
          <div>
            <h2 id="partners" className="text-section">
              Are you an IT reseller or MSP?
            </h2>
            <ul className="mt-4 space-y-2 text-[16.5px] leading-relaxed text-ink-700">
              <li>Partner pricing.</li>
              <li>Fast quotes for your clients.</li>
              <li>Licence delivery and renewals handled.</li>
            </ul>
          </div>
          <div className="mt-6 lg:mt-0">
            <PartnerCtaButton>Become a partner</PartnerCtaButton>
          </div>
        </div>
      </section>

      <section id="quote" aria-labelledby="quote-heading" className="container-page scroll-mt-32 py-14 lg:py-16">
        <div className="rounded-(--radius-lg) border border-line bg-surface-muted p-5 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-12">
            <div>
              <h2 id="quote-heading" className="text-section">
                Get a quote
              </h2>
              <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">
                Tell us who you are and what you need. We reply within one working day with a written quotation.
                Nothing is ordered or charged by sending this.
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
        <FaqList url={url} items={FAQS.map((faq) => ({ question: faq.question, answer: faq.answer }))} />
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
