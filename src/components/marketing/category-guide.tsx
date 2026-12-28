import { regionForRender } from "@/lib/region-server";
import { uaeLinkable } from "@/lib/region";
import { uaeCategoryGuide, uaeFaqs } from "@/lib/uae-guides";
import { uaeText } from "@/lib/uae-wording";
import { getDisplayCurrency } from "@/lib/display-currency";
import { headlinePriceMinor } from "@/lib/catalogue/headline-price";
import { showPrice, statesTaxSeparately } from "@/lib/price-display";
import { RelatedGuides } from "@/components/marketing/related-guides";
import { CompareWith, WhyBuyTechZoid } from "@/components/marketing/page-upgrades";
import { withBuyerFaqs } from "@/lib/content/buyer-faqs";
import { priceListReviewedLabel } from "@/lib/price-review";
import Link from "next/link";

import { prisma } from "@/lib/db";
import { AnswerBlock } from "@/components/marketing/answer-block";
import { answerFor } from "@/lib/content/answers";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { FaqList } from "@/components/ui/accordion";
import { Markdown } from "@/components/markdown";
import { GetInTouchCard } from "@/components/enquiry/get-in-touch-card";
import { TileShelf } from "@/components/home/product-shelves";
import { isHardware } from "@/lib/catalogue/hardware";
import { getSiteConfig } from "@/lib/site-config";
import { ProductGrid } from "@/components/marketing/product-card";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { JsonLd, absoluteUrl } from "@/lib/seo";
import { GUIDES_UPDATED, type CategoryGuide } from "@/lib/content/guides";
import { effectivePriceMinor } from "@/lib/money";
import { getProductsBySlugs } from "@/lib/queries/catalogue";
import { resolvePriceTokens } from "@/lib/price-tokens";
import { formatDate } from "@/lib/utils";
import { brandPagePath } from "@/lib/brand-hubs";

/**
 * A buying-guide page for a category of software: what it is, how to choose, every
 * product we sell in it with its price from the catalogue, and the questions
 * buyers ask. The price in the table and in the grid comes from the product's own
 * variants, never from the copy.
 */
/** The price pages a category page points at by their price-search names. */
const PRICE_ANCHORS: Array<{ slug: string; label: string }> = [
  { slug: "autocad", label: "AutoCAD 2026 subscription quote" },
  { slug: "autocad-lt", label: "AutoCAD LT price in India" },
  { slug: "revit", label: "Revit price in India" },
];

export async function CategoryGuidePage({ guide: indiaGuide }: { guide: CategoryGuide }) {
  const onUae = regionForRender() === "AE";
  // The UAE site reads the same guide with India wording turned into UAE wording, sentence by sentence.
  const guide = onUae ? uaeCategoryGuide(indiaGuide) : indiaGuide;
  const display = await getDisplayCurrency();
  const config = await getSiteConfig();
  const products = await getProductsBySlugs(guide.products.map((entry) => entry.slug));
  const bySlug = new Map(products.map((product) => [product.slug, product]));

  const guideFaqs = onUae ? uaeFaqs(withBuyerFaqs(`/${guide.slug}`, guide.faqs)) : withBuyerFaqs(`/${guide.slug}`, guide.faqs);
  const texts = [guide.intro, ...guide.sections.map((section) => section.markdown), ...guideFaqs.map((faq) => faq.answer)];
  const resolved = await resolvePriceTokens(texts);
  const intro = resolved[0]!;
  const sections = guide.sections.map((section, index) => ({ ...section, markdown: resolved[index + 1]! }));
  const faqs = guideFaqs.map((faq, index) => ({ ...faq, answer: resolved[1 + guide.sections.length + index]! }));

  const brandRows = guide.brands && guide.brands.length > 0
    ? await prisma.brand.findMany({
        where: { slug: { in: guide.brands }, deletedAt: null },
        select: { slug: true, name: true, summary: true },
      })
    : [];
  // A brand with no page on the UAE site (hardware makers) is not offered there.
  const brandCards = (guide.brands ?? [])
    .filter((slug) => regionForRender() !== "AE" || uaeLinkable(brandPagePath(slug)))
    .flatMap((slug) => brandRows.filter((row) => row.slug === slug));

  const url = absoluteUrl(`/${guide.slug}`);
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: guide.h1,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(`/products/${product.slug}`),
      name: product.name,
    })),
  };

  return (
    <div className="container-page pb-16">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: guide.h1.split(":")[0] ?? guide.h1 }]} />

      {/* The opening: the guide's own words on the left, a short enquiry card on the right, on a soft blue band. */}
      <div className="grid gap-8 rounded-(--radius-lg) bg-gradient-to-br from-sky-50 to-blue-100/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <header className="max-w-3xl">
          <h1 className="text-3xl leading-tight sm:text-[2.4rem]">{guide.h1}</h1>
          <p className="mt-3 text-meta text-ink-500">
            Last updated <time dateTime={GUIDES_UPDATED}>{formatDate(new Date(GUIDES_UPDATED))}</time>
          </p>
          <Markdown body={intro} className="prose-content mt-5 text-[18.5px]" />
        </header>
        <GetInTouchCard
          subject={guide.h1.split(":")[0]?.replace(/ in India$/i, "") ?? guide.h1}
          source={`category_${guide.slug}`}
          phone={config.phone.sales}
          email={config.email.sales}
        />
      </div>

      <AnswerBlock path={`/${guide.slug}`} inline />

      {/* A category with no written answer still opens with a plain 40-60 word one: no figure, only what the page lists. */}
      {answerFor(`/${guide.slug}`) || products.length === 0 ? null : (
        <section aria-labelledby="category-answer" className="mt-6 max-w-3xl rounded-(--radius-lg) border border-line bg-surface-muted p-5">
          <h2 id="category-answer" className="text-[1.1rem] font-semibold text-graphite-900">
            {guide.h1.split(":")[0]}: the short answer
          </h2>
          <p className="mt-2 text-[17.5px] leading-relaxed text-graphite-900">
            TechZoid supplies {products.length} products in this category, including {products.slice(0, 3).map((product) => product.name).join(", ")}. Prices
            shown in the comparison table come from our catalogue{onUae ? ", exclude 5% UAE VAT" : statesTaxSeparately(display) ? ", exclude GST" : ""} and are confirmed on a written quotation. Where no price is listed, use the
            price link to ask for today&apos;s quote{onUae ? "." : " with a GST invoice."}
          </p>
        </section>
      )}

      {guide.products.length > 0 ? (
      <section aria-labelledby="compare" className="mt-12">
        <h2 id="compare" className="text-[1.6rem] font-bold text-graphite-900">
          Compare the products
        </h2>
        <p className="mt-2 max-w-3xl text-[16.5px] text-ink-600">
          {guide.products.some((entry) => {
            const product = bySlug.get(entry.slug);
            return product ? product.variants.some((variant) => effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) > 0) : false;
          })
            ? onUae
              ? "Prices are shown in dirhams (AED) and exclude 5% UAE VAT. A written quotation confirms the final price."
              : `${statesTaxSeparately(display) ? "Prices exclude 18% GST. " : "Prices are converted from our rupee price list. "}Prices are indicative and confirmed on a written quotation. Source: TechZoid price list, last reviewed ${priceListReviewedLabel()}.`
            : onUae
              ? "These products are quoted to your seats and term. Ask for today's price on a written quotation."
              : "Hardware is quoted to your configuration and quantity, with a GST invoice. Ask for today's price on a written quotation."}
        </p>
        <TableWrap className="mt-5">
          <Table className="min-w-[48rem]">
            <thead>
              <tr>
                <Th>Product</Th>
                {guide.products.some((entry) => entry.type) ? <Th>Type</Th> : null}
                <Th>Used for</Th>
                <Th>Who it is for</Th>
                <Th className="text-right">{onUae ? "Price (excl. VAT)" : statesTaxSeparately(display) ? "Price (excl. GST)" : "Price"}</Th>
              </tr>
            </thead>
            <tbody>
              {guide.products.map((entry) => {
                const product = bySlug.get(entry.slug);
                if (!product) return null;
                const headline = headlinePriceMinor(product.variants);
                const prices = headline === null ? [] : [headline];
                return (
                  <Tr key={entry.slug}>
                    <Th scope="row" className="normal-case tracking-normal text-[16px] font-medium">
                      <Link href={`/products/${product.slug}`} className="text-accent-700 underline underline-offset-2">
                        {product.name}
                      </Link>
                    </Th>
                    {guide.products.some((item) => item.type) ? <Td>{entry.type ?? ""}</Td> : null}
                    <Td>{entry.use}</Td>
                    <Td>{entry.whoFor}</Td>
                    <Td className="text-right">
                      {prices.length > 0 ? (
                        <span className="font-semibold text-graphite-900">
                          {product.variants.filter((variant) => effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) > 0).length > 1 ? "from " : ""}
                          {showPrice(prices[0]!, product.variants[0]?.gstRatePercent ?? 18, display)}
                        </span>
                      ) : (
                        <Link href={`/enquiry?product=${encodeURIComponent(product.slug)}`} rel="nofollow" className="text-accent-700 underline underline-offset-2">
                          Get today&apos;s price
                        </Link>
                      )}
                      {prices.length > 0 ? (
                        <Link
                          href={`/enquiry?product=${encodeURIComponent(product.slug)}`}
                          rel="nofollow"
                          className="mt-1 block text-[15px] font-medium text-accent-700 underline underline-offset-2"
                        >
                          Get price
                        </Link>
                      ) : null}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </TableWrap>
      </section>
      ) : null}

      {(() => {
        const anchors = PRICE_ANCHORS.filter((anchor) => guide.products.some((entry) => entry.slug === anchor.slug));
        return anchors.length > 0 ? (
          <p className="mt-4 max-w-3xl text-[16.5px] text-ink-700">
            Price pages:{" "}
            {anchors.map((anchor, index) => (
              <span key={anchor.slug}>
                {index > 0 ? " · " : ""}
                <Link href={`/products/${anchor.slug}`} className="font-medium text-accent-700 underline underline-offset-2">
                  {onUae ? uaeText(anchor.label, { closer: false }) : anchor.label}
                </Link>
              </span>
            ))}
          </p>
        ) : null;
      })()}

      <div className="mt-6 max-w-3xl">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="mt-12 text-[1.6rem] font-bold text-graphite-900">{section.heading}</h2>
            <Markdown body={section.markdown} className="prose-content mt-4 text-[17.5px]" />
          </section>
        ))}
      </div>

      {products.length > 0 ? (
        <section className="mt-16" aria-labelledby="products-grid">
          <h2 id="products-grid" className="mb-6 text-[1.6rem] font-bold text-graphite-900">
            Buy {guide.h1.split(":")[0]?.replace(/ in India$/i, "")} from TechZoid
          </h2>
          <TileShelf id="category-shelf" title="In stock for quotation" products={products} contained={false} />
          <ProductGrid products={products.filter((product) => product.variants.length === 0 || isHardware(product))} />
        </section>
      ) : null}

      {brandCards.length > 0 ? (
        <section className="mt-16" aria-labelledby="brands-we-quote">
          <h2 id="brands-we-quote" className="text-[1.6rem] font-bold text-graphite-900">
            Brands we quote
          </h2>
          <p className="mt-2 max-w-3xl text-[16.5px] text-ink-600">
            {products.length > 0
              ? "More brands are quoted on request, on the same purchase order."
              : `These brands are quoted on request rather than listed with prices. Tell us what you need and we return a written quotation${onUae ? "." : " with a GST invoice."}`}
          </p>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {brandCards.map((brand) => (
              <li key={brand.slug}>
                <Link
                  href={brandPagePath(brand.slug)}
                  className="flex h-full flex-col rounded-(--radius-lg) border border-line bg-white p-5 transition-colors hover:border-graphite-300"
                >
                  <span className="text-[16.5px] font-semibold text-graphite-900">{brand.name} reseller in {onUae ? "the UAE" : "India"}</span>
                  <span className="mt-1.5 text-[15px] leading-relaxed text-ink-600">{brand.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <CompareWith path={`/${guide.slug}`} />
      <WhyBuyTechZoid path={`/${guide.slug}`} />

      <section id="faq" className="mt-16 max-w-3xl scroll-mt-32">
        <h2 className="mb-6 text-[1.6rem] font-bold text-graphite-900">Frequently asked questions</h2>
        <FaqList url={url} items={faqs} />
      </section>

      {guide.related.length > 0 ? (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-[1.3rem] font-bold text-graphite-900">Keep reading</h2>
          <ul className="prose-content mt-3 text-[17.5px]">
            {guide.related.filter((link) => regionForRender() !== "AE" || uaeLinkable(link.href)).map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
            {regionForRender() === "AE" ? null : (
              <li>
                <Link href="/price-list">Full price list</Link>
              </li>
            )}
          </ul>
        </section>
      ) : null}

      <QuickEnquiry contained={false} subject={guide.h1} source="category_page" heading="Get a quotation" />

      <RelatedGuides inline path={`/${guide.slug}`} />
      {products.length > 0 ? <JsonLd data={itemList} /> : null}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: guide.h1,
          url,
          dateModified: GUIDES_UPDATED,
          mainEntity: { "@type": "ItemList", numberOfItems: products.length },
        }}
      />
    </div>
  );
}
