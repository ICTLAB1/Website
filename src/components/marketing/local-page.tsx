import { AnswerBlock } from "@/components/marketing/answer-block";
import Link from "next/link";

import { PartnerShowcase } from "@/components/marketing/partner-showcase";
import { OfficeMap } from "@/components/contact/office-map";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { Markdown } from "@/components/markdown";
import { ProductGrid } from "@/components/marketing/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { FaqList } from "@/components/ui/accordion";
import { LOCAL_AREAS, LOCAL_PAGES_UPDATED, type LocalPage } from "@/lib/content/local-pages";
import { officeMapLinks } from "@/lib/office-map";
import { getProductsBySlugs } from "@/lib/queries/catalogue";
import { JsonLd, absoluteUrl, localBusinessPageSchema } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { formatDate } from "@/lib/utils";

/**
 * A local landing page: who this is for in Delhi / NCR, what we supply there, the office
 * on a map, the questions a local buyer asks, and a way to get a quote.
 *
 * The copy is per page (`lib/content/local-pages`); the facts every page shares (the
 * address, the phone, the cities served) come from the site settings and the list of
 * areas, so they are stated the same way on every page and cannot drift from the contact
 * page.
 */
export async function LocalPageView({ page }: { page: LocalPage }) {
  const [config, products] = await Promise.all([getSiteConfig(), getProductsBySlugs(page.products)]);
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  const ordered = page.products.flatMap((slug) => (bySlug.has(slug) ? [bySlug.get(slug)!] : []));
  const url = absoluteUrl(`/${page.slug}`);
  const address = config.formattedAddress;
  const links = address ? officeMapLinks({ name: config.entityName, address }) : null;
  const schema = links
    ? await localBusinessPageSchema({ areas: [...LOCAL_AREAS], mapUrl: links.profile, description: page.description })
    : null;

  return (
    <div className="container-page pb-16">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Delhi NCR", href: "/software-licensing-company-delhi" },
          { label: page.h1 },
        ]}
      />

      <header className="max-w-3xl">
        <h1 className="text-3xl leading-tight sm:text-[2.4rem]">{page.h1}</h1>
        <p className="mt-3 text-lead font-medium text-ink-600">{page.subheading}</p>
        <p className="mt-2 text-meta text-ink-500">
          Last updated <time dateTime={LOCAL_PAGES_UPDATED}>{formatDate(new Date(LOCAL_PAGES_UPDATED))}</time>
        </p>
        <Markdown body={page.intro} className="prose-content mt-5 text-[18.5px]" />
          <AnswerBlock path={`/${page.slug}`} inline />
      </header>

      <div className="mt-6 max-w-3xl">
        {page.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="mt-10 text-[1.6rem] font-bold text-graphite-900">{section.heading}</h2>
            <Markdown body={section.markdown} className="prose-content mt-4 text-[17.5px]" />
          </section>
        ))}
      </div>

      {ordered.length > 0 ? (
        <section className="mt-14" aria-labelledby="local-products">
          <h2 id="local-products" className="mb-6 text-[1.6rem] font-bold text-graphite-900">
            Licences we supply in Delhi NCR
          </h2>
          <ProductGrid products={ordered} />
        </section>
      ) : null}

      <section className="mt-14" aria-labelledby="local-office">
        <h2 id="local-office" className="text-[1.6rem] font-bold text-graphite-900">
          Our Delhi office and who we serve
        </h2>
        <div className="mt-5 grid gap-8 lg:grid-cols-2">
          <div className="text-[17.5px] leading-relaxed text-ink-700">
            {address ? (
              <address className="not-italic">
                <span className="font-semibold text-graphite-900">{config.entityName}</span>
                <br />
                {address}
              </address>
            ) : null}
            {config.phone.sales ? (
              <p className="mt-3">
                Call{" "}
                <a href={`tel:${config.phone.sales.replace(/[^+\d]/g, "")}`} className="font-medium text-accent-700 underline underline-offset-2">
                  {config.phone.sales}
                </a>
              </p>
            ) : null}
            <p className="mt-3">
              We supply businesses in {LOCAL_AREAS.slice(0, -1).join(", ")} and {LOCAL_AREAS[LOCAL_AREAS.length - 1]}. Quotes can be
              the same day on request, and set-up is remote or on site.
            </p>
            <p className="mt-3">
              <Link href="/software-licensing-company-delhi" className="font-medium text-accent-700 underline underline-offset-2">
                More about licensing in Delhi NCR
              </Link>
            </p>
          </div>
          {address ? <OfficeMap name={config.entityName} address={address} /> : null}
        </div>
      </section>

      {page.related.length > 0 ? (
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
      ) : null}

      <section id="faq" className="mt-14 max-w-3xl scroll-mt-32">
        <h2 className="mb-6 text-[1.6rem] font-bold text-graphite-900">Frequently asked questions</h2>
        <FaqList url={url} items={page.faqs} />
      </section>

      <PartnerShowcase className="mt-14" />

      <QuickEnquiry contained={false} subject={page.h1} source="local_page" heading="Get a quotation" />

      {schema ? <JsonLd data={schema} /> : null}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: page.title,
          url,
          description: page.description,
          dateModified: LOCAL_PAGES_UPDATED,
          about: { "@id": `${config.url}/#localbusiness` },
        }}
      />
    </div>
  );
}
