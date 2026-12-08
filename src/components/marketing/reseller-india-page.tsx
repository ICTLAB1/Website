import Link from "next/link";

import { currentPartnerLabel } from "@/lib/brand-partner";
import { ProductGrid } from "@/components/marketing/product-card";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { FaqList } from "@/components/ui/accordion";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { LOCAL_AREAS } from "@/lib/content/local-pages";
import { RESELLER_INDIA_UPDATED, type ResellerIndiaPage } from "@/lib/content/reseller-india";
import { prisma } from "@/lib/db";
import { telHref, whatsappHref } from "@/lib/product-context";
import { productListSelect } from "@/lib/queries/catalogue";
import { JsonLd, absoluteUrl, organizationSchema } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { formatDate } from "@/lib/utils";

const BRAND_NAMES = { autodesk: "Autodesk", microsoft: "Microsoft", "google-workspace": "Google Workspace" } as const;

/** "Microsoft Solutions Partner"; the label already carries the brand where it says so ("Google Workspace partner"). */
function partnerPhrase(name: string, label: string): string {
  return label.toLowerCase().startsWith(name.toLowerCase()) ? label : `${name} ${label}`;
}

const STEPS = [
  { title: "Quote", text: "You tell us the products, the number of users and whether it is new or a renewal. We reply in writing with each product listed separately." },
  { title: "GST invoice", text: "You confirm the quotation and we issue a GST invoice in your company's name, so that the input credit is claimable." },
  { title: "Licence delivery", text: "The licence is delivered digitally and we help with set-up. The delivery timeline is confirmed on your quotation." },
  { title: "Renewal", text: "We keep your renewal dates on file and contact you before they arrive." },
];

/**
 * "<Brand> reseller in India": who we are, what we supply, partner status as the site states it, where we
 * serve, how buying works, every product of the brand, six questions and a way to call or message us.
 */
export async function ResellerIndiaPageView({ page }: { page: ResellerIndiaPage }) {
  const [config, brandRecord, products] = await Promise.all([
    getSiteConfig(),
    prisma.brand.findFirst({
      where: { slug: page.brand, deletedAt: null },
      select: { partnerLabel: true, partnerConfirmedAt: true, partnerPublic: true },
    }),
    prisma.product.findMany({
      where: {
        status: "ACTIVE",
        deletedAt: null,
        brand: { slug: page.brand },
        ...(page.category ? { category: { slug: page.category } } : {}),
      },
      select: productListSelect,
      orderBy: [{ popularity: "desc" }, { name: "asc" }],
    }),
  ]);

  const brandName = BRAND_NAMES[page.brand];
  // The brand's current published designation, exactly as the rest of the site prints it; "<Brand> reseller" where it holds none.
  const label = currentPartnerLabel(brandRecord);
  const phrase = label ? partnerPhrase(brandName, label) : `${brandName} reseller`;
  const partner = `TechZoid is ${/^[aeiou]/i.test(phrase) ? "an" : "a"} ${phrase}${label && page.brand === "microsoft" ? " and a Microsoft CSP partner" : ""}.`;
  const url = absoluteUrl(`/${page.slug}`);
  const phone = config.phone.sales;
  const tel = telHref(phone);
  const wa = whatsappHref(phone, brandName, `/${page.slug}`);
  const areas = `${LOCAL_AREAS.slice(0, -1).join(", ")} and ${LOCAL_AREAS[LOCAL_AREAS.length - 1]}`;
  const quickAnswer = `${page.supplies} ${partner}`;

  return (
    <div className="container-page pb-16">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: brandName, href: page.hub.href }, { label: page.h1 }]} />

      <header className="max-w-3xl">
        <h1 className="text-3xl leading-tight sm:text-[2.4rem]">{page.h1}</h1>
        <p className="mt-2 text-meta text-ink-500">
          Last updated <time dateTime={RESELLER_INDIA_UPDATED}>{formatDate(new Date(RESELLER_INDIA_UPDATED))}</time>
        </p>
        <section aria-label="Quick answer" className="mt-6 rounded-(--radius-lg) border border-line bg-surface-muted p-5">
          <p className="text-label font-semibold uppercase tracking-[0.12em] text-accent-700">Quick answer</p>
          <p className="mt-2 text-[18.5px] leading-relaxed text-graphite-900">{quickAnswer}</p>
        </section>
      </header>

      <div className="mt-8 max-w-3xl space-y-10">
        <section aria-labelledby="partner-status">
          <h2 id="partner-status" className="text-[1.6rem] font-bold text-graphite-900">Partner status</h2>
          <p className="mt-3 text-[17.5px] leading-relaxed text-ink-700">
            {partner} You can check any seller&apos;s status yourself before you buy; our guide{" "}
            <Link href={page.guide.href} className="font-medium text-accent-700 underline underline-offset-2">
              {page.guide.label}
            </Link>{" "}
            shows how.
          </p>
        </section>

        <section aria-labelledby="cities">
          <h2 id="cities" className="text-[1.6rem] font-bold text-graphite-900">Cities served</h2>
          <p className="mt-3 text-[17.5px] leading-relaxed text-ink-700">
            We are based in Delhi NCR ({areas}) and deliver across India. Licences are delivered digitally, so the quotation, invoice and set-up help are the same wherever your office is.
            {page.delhi ? (
              <>
                {" "}
                <Link href={page.delhi.href} className="font-medium text-accent-700 underline underline-offset-2">
                  {page.delhi.label}
                </Link>
                .
              </>
            ) : null}
          </p>
        </section>

        <section aria-labelledby="how-buying-works">
          <h2 id="how-buying-works" className="text-[1.6rem] font-bold text-graphite-900">How buying works</h2>
          <ol className="mt-4 space-y-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-(--radius-md) border border-line bg-white p-4">
                <p className="font-semibold text-graphite-900">
                  Step {index + 1}: {step.title}
                </p>
                <p className="mt-1 text-[17px] leading-relaxed text-ink-700">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {products.length > 0 ? (
        <section className="mt-14" aria-labelledby="reseller-products">
          <h2 id="reseller-products" className="mb-2 text-[1.6rem] font-bold text-graphite-900">{page.productsHeading}</h2>
          <p className="mb-6 max-w-3xl text-[17px] text-ink-600">
            Each product page has its own price or quote option, what it includes and how to order. The wider range is on the{" "}
            <Link href={page.hub.href} className="font-medium text-accent-700 underline underline-offset-2">
              {page.hub.label}
            </Link>{" "}
            page.
          </p>
          <ProductGrid products={products} />
        </section>
      ) : null}

      <section id="faq" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="mb-6 text-[1.6rem] font-bold text-graphite-900">Frequently asked questions</h2>
        <FaqList url={url} items={page.faqs} />
      </section>

      <section aria-labelledby="reseller-contact" className="mt-14 max-w-3xl rounded-(--radius-lg) bg-graphite-900 p-6 sm:p-8">
        <h2 id="reseller-contact" className="text-[1.5rem] text-white">Talk to us</h2>
        <p className="mt-2 text-[16.5px] text-graphite-200">Call or message us with the products and number of users, and we reply with a written quotation.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {tel ? (
            <a href={tel} className="inline-flex h-12 items-center justify-center rounded-(--radius-md) bg-accent-700 px-6 text-[16.5px] font-medium text-white hover:bg-accent-800">
              Call {phone}
            </a>
          ) : null}
          {wa ? (
            <a href={wa} rel="noopener" className="inline-flex h-12 items-center justify-center rounded-(--radius-md) border border-white/30 px-6 text-[16.5px] font-medium text-white hover:bg-white/10">
              WhatsApp us
            </a>
          ) : null}
        </div>
      </section>

      <QuickEnquiry contained={false} subject={page.h1} source="reseller_page" heading="Get a quotation" />

      <JsonLd data={{ ...(await organizationSchema()), description: page.description }} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: page.title,
          url,
          description: page.description,
          dateModified: RESELLER_INDIA_UPDATED,
        }}
      />
    </div>
  );
}
