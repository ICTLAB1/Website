import { regionForRender } from "@/lib/region-server";
import { getDisplayCurrency } from "@/lib/display-currency";
import { headlineVariant } from "@/lib/catalogue/headline-price";
import { showPrice, statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { MicrosoftPriceNotice } from "@/components/marketing/microsoft-price-notice";
import { CustomerSay } from "@/components/reviews/customer-say";
import { BUY_BUTTON_LABEL, buyHref } from "@/lib/checkout";
import { AnswerBlock } from "@/components/marketing/answer-block";
import { RelatedGuides } from "@/components/marketing/related-guides";
import Link from "next/link";

import { OwnerLink } from "@/components/marketing/owner-link";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { FaqList } from "@/components/ui/accordion";
import { ButtonLink } from "@/components/ui/button";
import { GetInTouchCard } from "@/components/enquiry/get-in-touch-card";
import { getSiteConfig } from "@/lib/site-config";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { DIRECT_PURCHASE_ENABLED, isQuoteOnly } from "@/lib/catalogue/quote-only";
import { isDirectlyPurchasable } from "@/lib/catalogue/audience";
import { PLANS_UPDATED, type PlansPage } from "@/lib/content/plans";
import { prisma } from "@/lib/db";
import { M365ComparisonTable, M365Extras } from "@/components/marketing/m365-plans-sections";
import { loadPlanRows } from "@/lib/catalogue/plan-prices";
import { M365_PLAN_ROWS } from "@/lib/content/m365-plans";
import { effectivePriceMinor, formatMoney, gstAmountMinor } from "@/lib/money";
import { annualPriceParts, isAnnualPerUser, seatUnit } from "@/lib/price-display";
import { ApproxPriceMarker, PriceDisclaimer } from "@/components/pricing/price-disclaimer";
import { resolvePriceTokens } from "@/lib/price-tokens";
import { productListSelect, type ProductListItem } from "@/lib/queries/catalogue";
import { JsonLd, absoluteUrl } from "@/lib/seo";
import { formatDate } from "@/lib/utils";

/**
 * A plans-and-pricing page: each plan as a card with its price, what it includes and
 * how to buy it, in the groups a buyer chooses between.
 *
 * The price on a card is the cheapest public variant's, with the term that variant is
 * sold for; "what it includes" is the product's own feature list. Neither is typed here.
 */
type Card = ProductListItem & { features: string[] };

function termLabel(months: number | null): string {
  if (months == null) return "one-time";
  if (months === 1) return "per month";
  if (months === 12) return "per year";
  if (months % 12 === 0) return `for ${months / 12} years`;
  return `for ${months} months`;
}

function PlanCard({ product, display }: { product: Card; display: PriceDisplay }) {
  const inRupees = statesTaxSeparately(display);
  const quoteOnly = isQuoteOnly(product);
  const lead = quoteOnly ? undefined : headlineVariant(product.variants);
  const best = lead ? { variant: lead, price: effectivePriceMinor(lead.listPriceMinor, lead.salePriceMinor) } : undefined;
  const gst = best ? gstAmountMinor(best.price, best.variant.gstRatePercent) : 0;
  const annualParts =
    best && inRupees && isAnnualPerUser(best.variant)
      ? annualPriceParts(best.price, best.variant.currency, seatUnit(product.brand.slug))
      : null;
  const canBuy =
    DIRECT_PURCHASE_ENABLED &&
    best != null &&
    product.purchaseMode !== "ENQUIRY" &&
    isDirectlyPurchasable(best.variant.audience);

  return (
    <li className="flex flex-col rounded-(--radius-lg) border border-line bg-white p-6">
      <h3 className="text-[1.2rem] font-bold text-graphite-900">{product.name}</h3>
      <p className="mt-2 min-h-[3.5rem] text-[16px] leading-relaxed text-ink-600">{product.shortDescription}</p>

      <div className="mt-4 border-t border-line pt-4">
        {best ? (
          <>
            {inRupees && isAnnualPerUser(best.variant) ? (
              <p>
                <span className="text-[1.9rem] font-bold text-graphite-900">{annualParts!.amount}</span>
                <span className="ml-1.5 text-[16px] text-ink-700">{annualParts!.rest}</span>
              </p>
            ) : (
              <p>
                <span className="text-[1.9rem] font-bold text-graphite-900">{showPrice(best.price, best.variant.gstRatePercent, display)}</span>
                <span className="ml-1.5 text-[16px] text-ink-700">per user {termLabel(best.variant.termMonths)}</span>
              </p>
            )}
            <p className="mt-1 text-[16px]">
              <ApproxPriceMarker />
              {inRupees ? <span className="text-ink-700"> · {formatMoney(best.price + gst)} incl. {best.variant.gstRatePercent}% GST</span> : null}
            </p>
          </>
        ) : (
          <p>
            <span className="text-[1.3rem] font-bold text-graphite-900">Get today&apos;s price</span>
            <span className="block text-meta text-ink-500">Quoted on a written quotation</span>
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {canBuy ? (
          <ButtonLink
            href={buyHref(best!.variant.sku)}
            rel="nofollow"
            prefetch={false}
          >
            {BUY_BUTTON_LABEL}
          </ButtonLink>
        ) : (
          <ButtonLink href="/enquiry">Get a quote</ButtonLink>
        )}
        <ButtonLink href={`/products/${product.slug}`} variant="outline">
          View details
        </ButtonLink>
      </div>

      {product.features.length > 0 ? (
        <ul className="mt-5 space-y-2 border-t border-line pt-4 text-[16px] leading-snug text-ink-700">
          {product.features.slice(0, 6).map((feature) => (
            <li key={feature} className="flex gap-2">
              <span aria-hidden="true" className="mt-0.5 text-accent-700">✓</span>
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export async function PlansPricingPage({ page }: { page: PlansPage }) {
  const display = await getDisplayCurrency();
  const config = await getSiteConfig();
  const slugs = page.groups.flatMap((group) => group.slugs);
  const rows = await prisma.product.findMany({
    where: { slug: { in: slugs }, status: "ACTIVE", deletedAt: null },
    select: { ...productListSelect, features: true },
  });
  const bySlug = new Map(rows.map((row) => [row.slug, row as Card]));

  const faqAnswers = await resolvePriceTokens(page.faqs.map((faq) => faq.answer));
  const faqs = page.faqs.map((faq, index) => ({ ...faq, answer: faqAnswers[index]! }));
  const url = absoluteUrl(`/${page.slug}`);
  const shown = slugs.map((slug) => bySlug.get(slug)).filter((product): product is Card => Boolean(product));

  // The Microsoft 365 business page also carries the one table of every plan we sell.
  const isM365 = page.slug === "microsoft-365-business-plans-and-pricing";
  const planRows = isM365 ? await loadPlanRows(M365_PLAN_ROWS.map((plan) => plan.slug)) : null;
  const listed = isM365
    ? [...new Set([...M365_PLAN_ROWS.map((plan) => plan.slug), ...slugs])].filter(
        (slug) => planRows!.has(slug) || bySlug.has(slug),
      )
    : [];
  const listedNames = new Map<string, string>([
    ...[...(planRows ?? new Map()).entries()].map(([slug, row]) => [slug, row.name] as [string, string]),
    ...shown.map((product) => [product.slug, product.name] as [string, string]),
  ]);

  return (
    <div className="container-page pb-16">
      {/* A slim banner at the very top of the page, in the flow: it never covers anything. */}
      {page.slug.startsWith("microsoft") ? <MicrosoftPriceNotice contained={false} /> : null}
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: page.breadcrumb }]} />

      <div className="grid gap-8 rounded-(--radius-lg) bg-gradient-to-br from-sky-50 to-blue-100/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <header className="max-w-3xl">
          <h1 className="text-3xl leading-tight sm:text-[2.4rem]">{page.h1}</h1>
          <p className="mt-3 text-meta text-ink-500">
            Last updated <time dateTime={PLANS_UPDATED}>{formatDate(new Date(PLANS_UPDATED))}</time>
          </p>
          <OwnerLink path={`/${page.slug}`} className="mt-5 text-[18.5px]" />
          <p className="mt-4 text-[18.5px] leading-relaxed text-ink-700">{page.intro}</p>
          <AnswerBlock path={`/${page.slug}`} inline />
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/enquiry">Get a quotation</ButtonLink>
            <ButtonLink href={page.related[0]?.href ?? "/products"} variant="outline">
              {page.related[0]?.label ?? "All products"}
            </ButtonLink>
          </div>
        </header>
  <GetInTouchCard subject={page.breadcrumb} source={`plans_${page.slug}`} phone={config.phone.sales} email={config.email.sales} />
      </div>

      {planRows ? <M365ComparisonTable rows={planRows} display={display} /> : null}

      {page.groups.map((group) => {
        const cards = group.slugs.map((slug) => bySlug.get(slug)).filter((product): product is Card => Boolean(product));
        if (cards.length === 0) return null;
        return (
          <section key={group.heading} className="mt-14" aria-labelledby={`group-${group.slugs[0]}`}>
            <h2 id={`group-${group.slugs[0]}`} className="text-[1.7rem] font-bold text-graphite-900">
              {group.heading}
            </h2>
            <p className="mt-1 max-w-3xl text-[16.5px] text-ink-600">{group.blurb}</p>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {cards.map((product) => (
                <PlanCard key={product.slug} product={product} display={display} />
              ))}
            </ul>
            <PriceDisclaimer display={display} uae={regionForRender() === "AE"} />
          </section>
        );
      })}

      <section className="mt-16 max-w-4xl" aria-labelledby="which-plan">
        <h2 id="which-plan" className="text-[1.7rem] font-bold text-graphite-900">
          {isM365 ? "Which plan should you choose?" : "Which one is right for you"}
        </h2>
        <dl className={`mt-5 grid gap-4 sm:grid-cols-2 ${page.choose.length >= 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>
          {page.choose.map((item) => (
            <div key={item.heading} className="rounded-(--radius-lg) border border-line bg-surface-muted p-5">
              <dt className="text-[16.5px] font-semibold text-graphite-900">{item.heading}</dt>
              <dd className="mt-2 text-[16px] leading-relaxed text-ink-600">{item.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[16px] text-ink-600">
          Prices are indicative{statesTaxSeparately(display) ? ", exclude GST," : ""} and are confirmed on a written quotation that takes account of your quantity and
          licensing programme.
        </p>
      </section>

      {isM365 ? <M365Extras /> : null}

      <section id="faq" className="mt-16 max-w-3xl scroll-mt-32">
        <h2 className="mb-6 text-[1.7rem] font-bold text-graphite-900">Frequently asked questions</h2>
        <FaqList url={url} items={faqs.map((faq) => ({ question: faq.question, answer: faq.answer }))} />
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

      <CustomerSay
        brandSlug={page.slug.startsWith("adobe") ? "adobe" : page.slug.startsWith("autodesk") ? "autodesk" : "microsoft"}
        className="container-page border-t border-line py-10"
      />

      <QuickEnquiry contained={false} subject={page.h1} source="category_page" heading="Get a quotation" />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: page.h1,
          itemListElement: (isM365 ? listed : shown.map((product) => product.slug)).map((slug, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: absoluteUrl(`/products/${slug}`),
            name: listedNames.get(slug) ?? slug,
          })),
        }}
      />
      <RelatedGuides inline path={`/${page.slug}`} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: page.h1,
          url,
          dateModified: PLANS_UPDATED,
        }}
      />
    </div>
  );
}
