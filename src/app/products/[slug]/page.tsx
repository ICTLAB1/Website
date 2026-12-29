import { brandPagePath } from "@/lib/brand-hubs";
import { badgeSize } from "@/lib/badge-size";
import { headlinePriceMinor } from "@/lib/catalogue/headline-price";
import { MicrosoftPriceNotice } from "@/components/marketing/microsoft-price-notice";
import type { ReactNode } from "react";
import { isHeldBackFromSearch } from "@/lib/content/index-readiness";
import { ProductDepthSection } from "@/components/catalogue/product-depth";
import { PRODUCT_DEPTH, buyLine } from "@/lib/content/product-depth";
import { RelatedGuides } from "@/components/marketing/related-guides";
import { BrandLogoFrame } from "@/components/catalogue/brand-logo-frame";
import { isWideLogo } from "@/lib/product-logos";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { FaqList } from "@/components/ui/accordion";
import { SectionHeader } from "@/components/ui/section-header";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { NavButton } from "@/components/catalogue/nav-button";
import { CATEGORY_LANDING } from "@/lib/catalogue/clean-links";
import { ProductGrid } from "@/components/marketing/product-card";
import { VariantSelector } from "@/components/catalogue/variant-selector";
import { internationalCheckoutAvailable } from "@/lib/international-availability";
import { ProductPhoto } from "@/components/catalogue/product-photo";
import { RepresentativeImageNotice } from "@/components/catalogue/representative-image-notice";
import { SpecTable } from "@/components/catalogue/spec-table";
import { ConfigurationTable } from "@/components/catalogue/configuration-table";
import { HardwareQuotePanel } from "@/components/catalogue/hardware-quote-panel";
import {
  hardwareClassLabel,
  hardwareTitle,
  isHardware,
  isHardwareCategory,
} from "@/lib/catalogue/hardware";
import { productImageAlt } from "@/lib/catalogue/image-alt";
import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import { resolveProductPhoto } from "@/lib/representative-image";
import { getProductBySlug, getProductsBySlugs, getRelatedProducts } from "@/lib/queries/catalogue";
import { effectivePriceMinor } from "@/lib/money";
import { absoluteUrl, buildMetadata, JsonLd } from "@/lib/seo";
import { productTitle } from "@/lib/seo-copy";
import { OwnerLink } from "@/components/marketing/owner-link";
import { composeSnippet, credentialFor, priceLabel, priceTitle, priceSnippet } from "@/lib/catalogue/price-snippet";
import { hreflangFor } from "@/lib/hreflang";
import { isHardwareProduct } from "@/lib/catalogue/uae-hardware";
import { brandHubPath } from "@/lib/brand-hubs";
import { ConsumerPlanSections } from "@/components/catalogue/consumer-plan-sections";
import { PRODUCT_FACTS, PRODUCT_POINTERS } from "@/lib/content/product-facts";
import { DirectAnswer, QuickFacts } from "@/components/catalogue/quick-facts";
import { LastUpdated, ProductPriceAnswer, VariantPriceTable } from "@/components/catalogue/price-answer";
import { answerFor } from "@/lib/content/answers";
import { reviewedOn } from "@/lib/content/reviewed";
import { ADOBE_CC_FAQS } from "@/lib/content/adobe-cc-seo";
import { M365_BUSINESS_FAQS } from "@/lib/content/m365-business-seo";
import { resolvePriceTokens } from "@/lib/price-tokens";
import { categoryPageFor, GUIDES_UPDATED, PRODUCT_GUIDES } from "@/lib/content/guides";
import { GuidePriceBlock, ProductGuideIntro, ProductGuideSections, ProductGuideWhatIs, resolveProductGuide } from "@/components/catalogue/product-guide";
import { currentCertifications } from "@/lib/queries/certifications";
import { safeProductImage } from "@/lib/product-image";
import { schemaAvailabilityFor } from "@/lib/catalogue/schema-availability";
import { productRating, productReviews } from "@/lib/queries/reviews";
import {
  mayPublishAggregateRating,
  MAX_RATING,
  MIN_RATING,
} from "@/lib/reviews";
import { ReviewList } from "@/components/reviews/review-list";
import { AnswerBlock } from "@/components/marketing/answer-block";
import { ProductQuickAnswer } from "@/components/marketing/product-quick-answer";
import { isM365Product, M365PlansLink } from "@/components/marketing/m365-plans-link";
import { M365ThreePlanTable } from "@/components/marketing/m365-plans-sections";
import { loadPlanRows } from "@/lib/catalogue/plan-prices";
import { CompareWith } from "@/components/marketing/page-upgrades";
import { RelatedPages } from "@/components/marketing/related-pages";
import { withBuyerFaqs } from "@/lib/content/buyer-faqs";
import { EASY_SEARCH_BUYER_TOPICS, SEARCH_META } from "@/lib/content/easy-search-seo";
import { CustomerSay } from "@/components/reviews/customer-say";
import { getSiteConfig } from "@/lib/site-config";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { AutoCadPicker } from "@/components/marketing/pickers";
import { PlansTab } from "@/components/catalogue/plans-tab";
import { PriceTrustStrip } from "@/components/pricing/price-trust-strip";
import { getDisplayCurrency } from "@/lib/display-currency";
import { regionalMetadata } from "@/lib/regional-metadata";
import { UaeProductPage } from "@/components/catalogue/uae-product-page";
import { isUae } from "@/lib/region-server";
import { uaeDescription, uaeTitle } from "@/lib/uae-meta";
import { uaeShowsPrices } from "@/lib/queries/region-prices";
import { UAE_CONTACT } from "@/lib/region";

type PageProps = { params: Promise<{ slug: string }> };

/** Pre-renders the catalogue's route params; unknown slugs still resolve at request time. */
/**
 * Rendered on request, never prerendered.
 *
 * The root layout renders the header, which reads the session cookie to decide
 * whether to show "Sign in" or the account menu — so no page in this
 * application can be static HTML, and this route used to claim otherwise. It
 * declared `generateStaticParams`, which marked it SSG, and Next then tried to
 * statically generate it on demand and failed on the cookie read.
 *
 * Nothing is lost by dropping it. Every database read behind this page goes
 * through the tag-based cache, so the work per request is a cache lookup, and
 * an edit in the admin panel invalidates it immediately — which is better than
 * a prerender that only refreshes on redeploy.
 */

/**
 * Titles written by hand for a product that has no guide to carry one. The
 * Autodesk Construction Cloud landing page is titled as a guide, so the product
 * page, which has the price, is titled for the price.
 */
/**
 * Product pages that are not the main page for their "price in India" search describe what the page is for.
 * The price is still the catalogue's; the words around it say "subscription" and "buy" rather than "price in India".
 */
const PURPOSE_LEADS: Record<string, (price: string) => string> = {
  autocad: (price) => `AutoCAD subscription: ${price}.`,
  "adobe-creative-cloud-all-apps-teams": (price) => `Creative Cloud All Apps for Teams: ${price}.`,
};

/**
 * Pages whose title opens with the search phrase and then the stored price (or the year where it does not fit):
 * "Windows Server 2025 Standard Price in India: ₹12,523 + GST | TechZoid". Only pages whose title was not changed in
 * the cannibalization release (#151), which Google is still settling.
 */
const PRICE_TITLE_PHRASES: Record<string, string> = {
  "windows-server-2025-standard": "Windows Server 2025 Standard",
  "windows-server-2025-datacenter": "Windows Server 2025 Datacenter",
  "windows-server-2025-essentials": "Windows Server 2025 Essentials",
  "microsoft-office-ltsc-professional-plus-2024": "Office LTSC Pro Plus 2024",
  "adobe-illustrator-teams": "Adobe Illustrator",
  "3ds-max": "3ds Max",
  "microsoft-office-ltsc-standard-2024": "Office LTSC Standard 2024",
  "adobe-acrobat-pro-teams": "Adobe Acrobat Pro for Teams",
  "adobe-acrobat-standard-teams": "Adobe Acrobat Standard for Teams",
  "adobe-acrobat-studio": "Adobe Acrobat Studio",
  "microsoft-365-personal": "Microsoft 365 Personal",
  "microsoft-365-business-basic": "Microsoft 365 Business Basic",
  "microsoft-365-business-standard": "Microsoft 365 Business Standard",
};

const PRODUCT_TITLE_OVERRIDES: Record<string, string> = {
  "autodesk-construction-cloud": "Autodesk Construction Cloud – Price & Licence | TechZoid",
  "visio-plan-1": "Visio Plan 1 vs Plan 2 – Price & Features India | TechZoid",
  "visio-plan-2": "Visio Plan 2 vs Plan 1 – Price & Features India | TechZoid",
  "autodesk-arnold": "Arnold Rendering License Options – India | TechZoid",
  "autodesk-advance-steel": "Advance Steel License – Price in India | TechZoid",
};

async function generateMetadataIndia({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return buildMetadata({
      title: "Product not found",
      description: "This product is no longer listed in the catalogue.",
      path: `/products/${slug}`,
      noIndex: true,
    });
  }

  // Networking, server and storage products are hardware even without a form factor: no "Buy Licence".
  const kind =
    product.formFactor || isHardwareCategory(product.category.slug) || isHardwareCategory(product.category.parent?.slug)
      ? "hardware"
      : "software";
  const name = product.formFactor ? hardwareTitle(product.name, product.formFactor) : product.name;

  return buildMetadata({
    /*
     * One pattern for every product: "<Name> Price in India – Buy Licence |
     * TechZoid" (hardware: "… Price in India – Get Quote"), under sixty
     * characters wherever the name allows — see `lib/seo-copy`. It is the whole
     * string, so the layout's `%s | TechZoid` template must not append to it.
     *
     * It supersedes the hand-written `seoTitle` on the five products that had
     * one. Those said the same thing in five different shapes, and the decision
     * was one pattern for the catalogue.
     */
    absoluteTitle: true,
    title: SEARCH_META[product.slug]?.title
      ? SEARCH_META[product.slug]!.title!
      : PRICE_TITLE_PHRASES[product.slug]
      ? priceTitle(PRICE_TITLE_PHRASES[product.slug]!, product)
      : PRODUCT_TITLE_OVERRIDES[product.slug]
      ? PRODUCT_TITLE_OVERRIDES[product.slug]!
      : PRODUCT_GUIDES[product.slug]?.seoTitle
      ? PRODUCT_GUIDES[product.slug]!.seoTitle!
      : PRODUCT_GUIDES[product.slug]
      ? productTitle(PRODUCT_GUIDES[product.slug]!.seoName ?? PRODUCT_GUIDES[product.slug]!.displayName, "software")
      : productTitle(name, kind),
    // The price in the snippet, from the catalogue: "<Product> price in India: ₹X /user/year + 18% GST. ..."
    finalDescription: true,
    description: SEARCH_META[product.slug]?.description
      ? SEARCH_META[product.slug]!.description!(credentialFor(product.brand), priceLabel(product))
      : PURPOSE_LEADS[product.slug]
      ? composeSnippet(PURPOSE_LEADS[product.slug]!(priceLabel(product)), credentialFor(product.brand), "Renewals handled by TechZoid.")
      : priceSnippet(
          product,
          PRODUCT_GUIDES[product.slug]?.seoName ?? PRODUCT_GUIDES[product.slug]?.displayName ?? name,
          kind,
          credentialFor(product.brand),
        ),
    path: `/products/${product.slug}`,
    // Model-name pages with no stored specification ask not to be indexed yet (see index-readiness.ts).
    noIndex: isHeldBackFromSearch(product.slug) ? "thin" : undefined,
    // Hardware is not sold on the UAE site, so it has no UAE twin to point at.
    languages: isHardwareProduct(product) ? undefined : hreflangFor(`/products/${product.slug}`),
    keywords: [...product.keywords, product.brand.name, product.name],
  });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  const india = await generateMetadataIndia(...args);
  if (!(await isUae())) return india;
  // The UAE site's own title and description: no rupee price, no GST, quoted in AED.
  const { slug } = await args[0].params;
  const product = await getProductBySlug(slug);
  if (!product) return await regionalMetadata(india);
  const uae = await regionalMetadata(india);
  const priced = await uaeShowsPrices();
  const path = `/products/${product.slug}`;
  const title = uaeTitle(`${product.name} – ${priced ? "Price and Quote" : "Request a Quote"}`, { absolute: true, authored: true, path });
  const description = uaeDescription(
    priced
      ? `See the price of ${product.name} from ${product.brand.name} and request a written quotation. Prices exclude ${UAE_CONTACT.vatPercent}% UAE VAT.`
      : `Request a written quotation for ${product.name} from ${product.brand.name}. Prices exclude ${UAE_CONTACT.vatPercent}% UAE VAT.`,
    { title: product.name, path, authored: true },
  );
  return {
    ...uae,
    title: { absolute: title },
    description,
    openGraph: uae.openGraph ? { ...uae.openGraph, title, description } : uae.openGraph,
    twitter: uae.twitter ? { ...uae.twitter, title, description } : uae.twitter,
  };
}

/**
 * Turns `[label](/path)` in a product description into a link, and nothing else.
 *
 * Descriptions are plain paragraphs, but the ones that say how a model compares
 * with its siblings need to point at them. Only site-relative addresses are
 * accepted, so a description can never carry an outside link or markup.
 */
function withInternalLinks(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const at = match.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      <Link key={`${at}-${match[2]}`} href={match[2]!}>
        {match[1]}
      </Link>,
    );
    last = at + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(
    product.id,
    product.categoryId,
    product.brandId,
    6,
  );
  // The UAE site shows no price anywhere: a quote-only page of its own, with no India copy on it.
  if (await isUae()) {
    const { currency, rates } = await getDisplayCurrency();
    return (
      <UaeProductPage
        product={product}
        related={related}
        hardware={isHardware(product)}
        display={currency === "AED" ? { currency, rates } : undefined}
      />
    );
  }
  const config = await getSiteConfig();
  // The publisher's programme badge, only while the brand record may state it.
  const partnerBadge = (await currentPartnerBadges()).find(
    (badge) => badge.slug === product.brand.slug,
  );
  const [reviews, rating] = await Promise.all([
    productReviews(product.slug),
    productRating(product.slug),
  ]);

  const rawGuide = PRODUCT_GUIDES[product.slug];
  const guide = rawGuide ? await resolveProductGuide(rawGuide) : null;
  const guideRelated = guide ? await getProductsBySlugs(guide.related) : [];
  const categoryLink = categoryPageFor(product.slug);
  const certifications = guide ? (await currentCertifications()).map((row) => row.standard) : [];
  const offices = [
    config.address.city,
    config.secondaryEntity && /ajman/i.test(config.secondaryEntity.address) ? "Ajman" : null,
  ].filter((office): office is string => Boolean(office));

  const defaultVariant = product.variants[0];
  const pricedVariants = product.variants.filter(
    (variant) => variant.listPriceMinor > 0,
  );
  const variantPrices = product.variants
    .map((variant) =>
      effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor),
    )
    .filter((price) => price > 0)
    .sort((a, b) => a - b);
  // The headline "from" price: the Level 1, one-year, single-user option where that leads, else the lowest.
  const lowestPrice = headlinePriceMinor(product.variants) ?? undefined;
  const highestPrice = variantPrices[variantPrices.length - 1];
  // A real price on show: the same test the structured data uses for its Offer.
  const hasRealPrice = Boolean(lowestPrice) && !isQuoteOnly(product);
  // "Last updated": the later of the record's own change and the last review of the product copy.
  // A page that was read through on a stated day says "Last reviewed" with that day (see `lib/content/reviewed`).
  const reviewedDay = reviewedOn(`/products/${product.slug}`);
  const lastUpdated = new Date(Math.max(product.updatedAt.getTime(), new Date(GUIDES_UPDATED).getTime(), reviewedDay ? new Date(reviewedDay).getTime() : 0));

  /**
   * What a figure in the structured data actually means.
   *
   * Every human-facing surface on this site states the basis of a price: the
   * product page says "Indicative price, excluding GST — subject to
   * confirmation" and names the commitment and the term beside each SKU, the
   * catalogue cards say "+ GST (18%) · per seat", and the price filter is
   * labelled "Price (excl. GST)". The structured data said none of it. It
   * emitted a bare number, which a search engine is entitled to read as the
   * price a buyer pays — 18% under the real one, for an unstated quantity,
   * over an unstated term.
   *
   * `UnitPriceSpecification` is the property for exactly this, and every value
   * here is read off the variant rather than assumed: `valueAddedTaxIncluded`
   * from the fact that `gstRatePercent` is applied on top, the reference
   * quantity from `seats`, the billing period from `termMonths`. A perpetual
   * licence has no `termMonths` and gets no billing period, rather than a
   * default that would describe it as a subscription.
   */
  const priceSpecification = (variant: {
    currency: string;
    listPriceMinor: number;
    salePriceMinor: number | null;
    seats: number;
    termMonths: number | null;
  }) => ({
    "@type": "UnitPriceSpecification",
    price: (
      effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) / 100
    ).toFixed(2),
    priceCurrency: variant.currency,
    // GST is added on the invoice, never included in a listed figure.
    valueAddedTaxIncluded: false,
    referenceQuantity: {
      "@type": "QuantitativeValue",
      value: variant.seats,
      // C62: "one", the UN/CEFACT code for a dimensionless count.
      unitCode: "C62",
      unitText: variant.seats === 1 ? "user" : "users",
    },
    ...(variant.termMonths
      ? { billingDuration: `P${variant.termMonths}M` }
      : {}),
  });

  /*
   * The one `Availability` this product has, in schema.org's vocabulary.
   *
   * There is no per-variant stock state in the catalogue — `availability`
   * lives on `Product`, not `ProductVariant` — so every nested offer below
   * states the same value the parent `AggregateOffer` already did rather than
   * inventing a distinction the data does not draw.
   */
  const parentCategory = product.category.parent;
  const hardware = isHardware(product);
  const schemaAvailability = schemaAvailabilityFor(product, hardware);
  // Every product page opens with a short answer: the written one where there is one, else this one.
  const generatedAnswer = answerFor(`/products/${product.slug}`) ? null : (
    <ProductQuickAnswer product={{ ...product, brandName: product.brand.name, categorySlug: product.category.slug, categoryName: product.category.name }} />
  );

  // Business Basic and Business Standard show the three Business plans side by side, priced from the catalogue.
  const threePlanRows =
    product.slug === "microsoft-365-business-basic" || product.slug === "microsoft-365-business-standard"
      ? await loadPlanRows(["microsoft-365-business-basic", "microsoft-365-business-standard", "microsoft-365-business-premium"])
      : null;

  /*
   * The product's own FAQs, or the brand's as a fallback — never both.
   *
   * Mixing them would put an answer about the programme beside an answer about
   * this model under one heading, and a reader cannot tell which is which. The
   * heading below names the brand when these are the brand's.
   */
  /*
   * The long-form buying guide, where one has been written for this product. Its
   * six questions come first and the product's own follow, de-duplicated by
   * question, so there is one FAQ list and one FAQPage block.
   */
  const ownBase = product.faqs.length > 0 ? product.faqs : product.brand.faqs;
  // Prompt 28: the Microsoft 365 Business pages carry extra questions, from Microsoft's own pages, ahead of their own.
  const m365Extra = M365_BUSINESS_FAQS[product.slug] ?? ADOBE_CC_FAQS[product.slug] ?? [];
  const baseFaqs =
    m365Extra.length > 0
      ? [...m365Extra, ...ownBase.filter((faq) => !m365Extra.some((extra) => extra.question.trim().toLowerCase() === faq.question.trim().toLowerCase()))]
      : ownBase;
  const ownFaqs = guide?.ownFaqsOnly
    ? guide.faqs
    : guide
    ? [
        ...guide.faqs,
        ...baseFaqs.filter(
          (faq) => !guide.faqs.some((own) => own.question.trim().toLowerCase() === faq.question.trim().toLowerCase()),
        ),
      ]
    : baseFaqs;
  // The six buyer questions (moving a licence, GST invoice, delivery, renewal, cancellation, devices) on the pages that carry them.
  const faqs = withBuyerFaqs(`/products/${product.slug}`, ownFaqs, EASY_SEARCH_BUYER_TOPICS[product.slug]);
  // A product's own FAQ rows may carry `{{price:slug}}` tokens, so a figure in an answer is the catalogue's.
  const resolvedAnswers = await resolvePriceTokens(faqs.map((faq) => faq.answer));
  const shownFaqs = faqs.map((faq, index) => ({ ...faq, answer: resolvedAnswers[index] ?? faq.answer }));

  /*
   * Asked of the same resolver the picture uses, so the notice appears exactly
   * when the illustration does. Deriving it a second way here — "no imageUrl",
   * say — is how a page ends up with a caveat over a real photograph, or worse,
   * an illustration with nothing said about it.
   */
  const photo = resolveProductPhoto(product);
  const showsRepresentativeImage = photo.representative;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    sku: defaultVariant?.sku,
    category: product.category.name,
    brand: { "@type": "Brand", name: product.brand.name },
    url: absoluteUrl(`/products/${product.slug}`),
    /*
     * The photograph, and only a photograph.
     *
     * `image` is a required property of Google's Product type — without it the
     * page gets no product rich result at all, so no picture, no price and no
     * availability beside the result. Which makes it tempting to put the
     * category illustration here, and that is exactly what must not happen:
     * `image` in this block asserts "this is a picture of this product", which
     * is the claim the representative-image disclaimer three lines up exists
     * to deny. Saying it to a customer and unsaying it to a crawler is worse
     * than saying nothing.
     *
     * So a real photograph is declared and an illustration is not, and the
     * rich result arrives when the photograph does.
     */
    /*
     * Hardware only, now that software carries an application icon.
     *
     * Setting `imageUrl` on the Adobe products made this declare the icon as
     * the product's image, and `verify:seo` caught what that meant: the page
     * announced a photograph to a search engine and showed none, because the
     * photo frame is drawn for hardware. The surfaces disagreed.
     *
     * Rendering the icon fixes half of it and not the right half. `image` on
     * a Product means a picture of the product, and Google wants one large
     * enough to put beside a result — these marks are 18 to 40 pixels square,
     * cut from a screenshot. Declaring one is a poor rich result at best and a
     * rejected one at worst, and it is not what the property is for. The icon
     * is shown to a reader, who can see what it is, and withheld from the
     * markup, which cannot.
     */
    ...(photo.src && !photo.representative && hardware
      ? { image: absoluteUrl(photo.src) }
      : {}),
    /*
     * Software: the product's own mark (its application icon or logo), added at
     * the business's request so a product carries an `image`. Only where the page
     * itself shows that mark — `verify:seo` holds the markup and the page to the
     * same statement — so a product with no mark of its own declares none rather
     * than borrowing the publisher's logo for it. Never for hardware that has
     * only an illustration.
     */
    ...(!hardware
      ? (() => {
          const mark = safeProductImage(product.imageUrl);
          return mark ? { image: absoluteUrl(mark) } : {};
        })()
      : {}),
    /*
     * The manufacturer's own part number, where the catalogue holds one.
     *
     * `mpn` is one of the global identifiers Google accepts in place of a GTIN,
     * and it is the only one this business can ever legitimately supply: a GTIN
     * is assigned by GS1 to the manufacturer, not to a reseller, and a licence
     * for downloadable software has none at all.
     *
     * `partNumber` is the manufacturer's, taken from their line card — never
     * TechZoid's internal SKU, which is `ProductVariant.sku` and deliberately
     * not published here. Absent where no part number is recorded, because an
     * invented identifier is worse than a missing one: Google matches products
     * across merchants on it, and a wrong value attaches this listing to
     * somebody else's product.
     */
    ...(product.partNumber?.trim() ? { mpn: product.partNumber.trim() } : {}),
    /*
     * `manufacturer`, for hardware only.
     *
     * On a workstation the brand and the manufacturer are the same company and
     * saying so is useful. On a software licence they are not reliably the
     * same thing — the publisher licenses it, somebody else may distribute it —
     * and asserting one would be stating something this catalogue does not
     * actually record.
     */
    ...(hardware
      ? { manufacturer: { "@type": "Organization", name: product.brand.name } }
      : {}),
    /*
     * An offer wherever there is a price, and `isQuoteOnly` is the one question
     * asked.
     *
     * This used to exclude hardware by name, on the reasoning that hardware is
     * quoted and never listed at a price. That stopped being true when the
     * business asked for a price on every listing: the exclusion would have
     * left a hardware page showing a figure to a shopper and none to a search
     * engine, which is the surfaces disagreeing with each other — the thing
     * the rest of this block exists to prevent.
     *
     * `lowestPrice` and `isQuoteOnly` together already say everything the
     * excluded term said: no price, no offer. Nothing here may default a
     * missing price to zero, which reads as free.
     */
    /*
     * The offer matches what the page itself shows: a price on a software
     * product with one, none on hardware or an enquiry-only row. Structured
     * data is the one surface nobody thinks to check by eye, so it is asked
     * the same `isQuoteOnly` question as the visible price rather than a
     * separate rule that could quietly disagree with it.
     */
    ...(lowestPrice && !isQuoteOnly(product)
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: defaultVariant?.currency ?? "INR",
            // The headline price (see `headlineVariant`), stated as both `price` and `lowPrice` so a reader of either
            // property gets the same figure the page and its cards show.
            price: (lowestPrice / 100).toFixed(2),
            lowPrice: (lowestPrice / 100).toFixed(2),
            /*
             * `highPrice` as well, where the variants differ.
             *
             * Without it an aggregate of three commitments — ₹1,100 billed
             * monthly, ₹11,800 billed yearly — presents as the single figure
             * ₹1,100, which is the cheapest line on the page read as the price
             * of the product. A range is what the page shows and a range is
             * what this is; omitted where every variant costs the same, since
             * `lowPrice` alone already says it.
             */
            ...(highestPrice && highestPrice !== lowestPrice
              ? { highPrice: (highestPrice / 100).toFixed(2) }
              : {}),
            // The basis the range is quoted on, stated once for the aggregate.
            valueAddedTaxIncluded: false,
            url: absoluteUrl(`/products/${product.slug}`),
            offerCount: pricedVariants.length,
            availability: schemaAvailability,
            seller: { "@type": "Organization", name: config.entityName },
            /*
             * Every priced variant, named by its own SKU.
             *
             * `AggregateOffer.offers` is the schema.org property for exactly
             * this — the individual Offers an aggregate summarises — and until
             * now nothing populated it, so a licence with three terms (say,
             * monthly, annual and triennial) surfaced as one undifferentiated
             * price range with no way for a crawler to tell the SKUs apart.
             * `product.variants` here is already the publicly-visible set
             * (`publicVariantWhere`, applied in the query this page reads),
             * so nothing gated behind a quote or an eligibility check reaches
             * this block.
             */
            offers: pricedVariants.map((variant) => ({
              "@type": "Offer",
              sku: variant.sku,
              name: variant.name,
              price: (
                effectivePriceMinor(
                  variant.listPriceMinor,
                  variant.salePriceMinor,
                ) / 100
              ).toFixed(2),
              priceCurrency: variant.currency,
              availability: schemaAvailability,
              // The page this offer is for: a crawler can tie each price to the page that states it.
              url: absoluteUrl(`/products/${product.slug}`),
              /*
               * The same figure again, with its basis attached. `price` stays
               * because Google reads it; the specification is what says the
               * number excludes GST, covers this many users, and runs for this
               * long — which is what the page says beside the SKU and what the
               * markup used to leave out.
               */
              priceSpecification: priceSpecification(variant),
            })),
          },
        }
      : {}),
    /*
     * `aggregateRating`, and only when there is something to aggregate.
     *
     * Review markup is the most abused structured data on the web, and search
     * engines police it in proportion: stars on a page with no visible reviews,
     * or reviews a business wrote about itself, cost a domain its rich results
     * and sometimes more than that. Three things have to hold before this is
     * emitted, and all three are enforced rather than assumed —
     *
     *   the reviews are APPROVED, which `productRating` requires;
     *   each one traces to an order placed by the account that wrote it, which
     *     `submitReview` establishes and the schema's non-null `orderId` keeps;
     *   they are rendered on this page, immediately below, so a reader can
     *     check the number against the reviews it came from.
     *
     * `mayPublishAggregateRating` is the gate. It says no on zero reviews,
     * which is the case this exists for: an empty `aggregateRating` with a
     * `ratingValue` of 0 is a product advertised to Google as universally
     * disliked.
     */
    ...(mayPublishAggregateRating(rating) && rating.average !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.average,
            reviewCount: rating.count,
            bestRating: MAX_RATING,
            worstRating: MIN_RATING,
          },
        }
      : {}),
  };

  return (
    <div className="container-page pb-16">
      {product.brand.slug === "microsoft" ? <MicrosoftPriceNotice contained={false} /> : null}
      {/* The product's own name, read by the call/WhatsApp links and the click events. */}
      <span hidden data-product-name={product.name} />
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          ...(categoryLink
            ? [
                // The buying guide for the category this product is sold in, e.g. "CAD software".
                {
                  label: categoryLink.label.replace(/ in India$/i, ""),
                  href: categoryLink.href,
                },
              ]
            : [
                ...(parentCategory
                  ? [
                      {
                        label: parentCategory.name,
                        href: CATEGORY_LANDING[parentCategory.slug],
                      },
                    ]
                  : []),
                {
                  label: product.category.name,
                  href: CATEGORY_LANDING[product.category.slug],
                },
              ]),
          // The brand's hub between the category and the product, so the trail reads category, brand, product.
          ...(!hardware ? [{ label: product.brand.name, href: brandHubPath(product.brand.slug) }] : []),
          { label: product.name },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={brandPagePath(product.brand.slug)}
              className="text-[15px] font-semibold uppercase tracking-wide text-accent-700 hover:underline"
            >
              {product.brand.name}
            </Link>
            {partnerBadge ? (
              <Link
                href={brandPagePath(partnerBadge.slug)}
                className="inline-flex"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={partnerBadge.badge}
                  alt={`${partnerBadge.name} ${partnerBadge.label}`}
                  {...badgeSize(partnerBadge.badge)}
                  className="h-9 w-auto object-contain"
                  loading="lazy"
                />
              </Link>
            ) : null}
            {/*
              Stock language is for things that have stock.

              "In Stock" on an annual AutoCAD subscription says the licence is
              sitting on a shelf, which is not a thing a licence does — and on a
              site selling to procurement officers it reads as a delivery
              promise nobody made. The colour is unchanged, because the meaning
              is unchanged: it is available. Only the noun was wrong.
            */}
            <StatusBadge
              status={product.availability}
              label={
                product.availability === "IN_STOCK" && !hardware
                  ? "Available to order"
                  : undefined
              }
            />
            {product.featured ? <Badge tone="brand">Featured</Badge> : null}
          </div>

          {/*
            The application mark beside the name, for a licence.
            
            Hardware has a photograph further down the page; software had
            nothing at all, so a product page opened with a line of text where
            the publisher's own catalogue opens with a recognisable icon. It is
            decorative here in the strict sense — the name is right beside it
            and says the same thing — so it carries an empty alt and is not
            announced twice.
          */}
          <div className="mt-3 flex items-start gap-3">
            <h1 className="text-3xl leading-tight sm:text-[2.35rem]">
              {SEARCH_META[product.slug]?.h1 ?? (guide ? (guide.h1 ?? `${guide.seoName ?? guide.displayName} – Price in India`) : product.name)}
            </h1>
          </div>
          <OwnerLink path={`/products/${product.slug}`} className="mt-3 max-w-2xl" />
          {guide?.subheading ? (
            <p className="mt-2 max-w-2xl text-lead font-medium text-ink-600">{guide.subheading}</p>
          ) : null}
          {(hasRealPrice || guide?.whatIs || answerFor(`/products/${product.slug}`) || reviewedDay) && !hardware ? <LastUpdated date={lastUpdated} reviewed={Boolean(reviewedDay)} /> : null}

          {hardware ? (
            <p className="mt-2 text-lead font-medium text-ink-600">
              {hardwareClassLabel(product.formFactor!)}
              {product.series ? ` · ${product.series} series` : ""}
            </p>
          ) : null}

          {/*
            A page written for the plain product name opens with its own two or
            three sentences (what it is, who it is for, then the price line), so
            the catalogue's one-liner is not repeated above it.
          */}
          {(guide?.whatIs && !hardware) || !answerFor(`/products/${product.slug}`) ? null : (
            <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-ink-600">
              {product.shortDescription}
            </p>
          )}

          {guide?.whatIs && !hardware ? (
            <>
              <AnswerBlock path={`/products/${product.slug}`} inline />
              {generatedAnswer}
              <ProductGuideIntro guide={guide} />
              <ProductGuideWhatIs guide={guide} />
              <GuidePriceBlock variants={product.variants} productName={guide.displayName} display={await getDisplayCurrency()} />
              {threePlanRows ? <M365ThreePlanTable rows={threePlanRows} current={product.slug} display={await getDisplayCurrency()} /> : null}
            </>
          ) : (
            <>
              <AnswerBlock path={`/products/${product.slug}`} inline />
              {/* Every product page opens with a short answer: the written one where there is one, else this. */}
              {generatedAnswer}
              {guide && !hardware ? (
                <>
                  <GuidePriceBlock variants={product.variants} productName={guide.displayName} display={await getDisplayCurrency()} />
                  <ProductGuideIntro guide={guide} />
                </>
              ) : null}
              {/* A direct price answer and a plain price table where the page has neither already. */}
              {!guide && !hardware && hasRealPrice ? (
                <>
                  {answerFor(`/products/${product.slug}`) ? null : (
                    <ProductPriceAnswer
                      name={product.name}
                      shortDescription={product.shortDescription}
                      variants={product.variants}
                      year={new Date().getFullYear()}
                    />
                  )}
                  <VariantPriceTable name={product.name} variants={product.variants} />
                </>
              ) : null}
            </>
          )}

          {/* Quote-only products with no written answer still get a plain direct answer, with no figure in it. */}
          {!guide && !hardware && !hasRealPrice && !answerFor(`/products/${product.slug}`) ? (
            <DirectAnswer name={product.name} paragraphs={PRODUCT_FACTS[product.slug]?.whatIs ?? []} />
          ) : null}

          {!hardware ? (
            <QuickFacts
              name={guide?.displayName ?? product.name}
              variants={product.variants}
              deliveryNotes={product.deliveryNotes}
              supportNotes={product.supportNotes}
              publisherFacts={PRODUCT_FACTS[product.slug]?.facts}
            />
          ) : null}

          {PRODUCT_POINTERS[product.slug] ? (
            <p className="mt-4 text-meta text-ink-600">
              Also listed:{" "}
              {PRODUCT_POINTERS[product.slug]!.map((pointer, index) => (
                <span key={pointer.slug}>
                  {index > 0 ? ", " : ""}
                  <Link href={`/products/${pointer.slug}`} className="font-medium text-accent-700 underline underline-offset-2">
                    {pointer.label}
                  </Link>
                </span>
              ))}
              . Ask us if you are unsure which licence option you need.
            </p>
          ) : null}

          {categoryLink ? (
            <p className="mt-4 text-meta text-ink-600">
              Comparing options?{" "}
              <Link href={categoryLink.href} className="font-medium text-accent-700 underline underline-offset-2">
                See all {categoryLink.label.replace(/ in India$/i, "").replace(/ Software$/, " software")}
              </Link>
              .
            </p>
          ) : null}

          {/* The brand's hub, so every product page passes weight up to the page that is meant to rank for the brand. */}
          {!hardware ? (
            <p className="mt-2 text-meta text-ink-600">
              More from {product.brand.name}:{" "}
              <Link href={brandHubPath(product.brand.slug)} className="font-medium text-accent-700 underline underline-offset-2">
                {product.brand.name} reseller in India
              </Link>
              .
            </p>
          ) : null}

          {/*
            Who sells what to whom, in one sentence, on every hardware page.
            It is the sentence the whole catalogue can be misread without: a
            page listing HP products under this company's name reads to a
            careless eye as a claim about HP. Naming the manufacturer as the
            manufacturer and this company as the supplier settles it before the
            specifications start.
          */}
          {hardware ? (
            <p className="mt-4 max-w-2xl rounded-(--radius-md) border border-line bg-surface-muted px-4 py-3 text-meta leading-relaxed text-ink-600">
              A {hardwareClassLabel(product.formFactor!).toLowerCase()} from{" "}
              <span className="font-medium text-graphite-900">
                {product.brand.name}
              </span>
              , supplied by {config.entityName}.
            </p>
          ) : null}

          {hardware ? (
            <div className="mt-8 rounded-(--radius-lg) border border-line p-6">
              {photo.src ? (
                <ProductPhoto
                  src={product.imageUrl}
                  formFactor={product.formFactor}
                  alt={productImageAlt(product)}
                  ratio="16/10"
                  sizes="(min-width: 1024px) 46rem, 92vw"
                  priority
                />
              ) : (
                <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} ratio="16/10" />
              )}
              {/*
                Directly under the picture it qualifies, not at the foot of the
                page. This is the surface a buyer builds their expectation of
                the goods from, and a caveat they have to go looking for is a
                caveat they were not given.
              */}
              {showsRepresentativeImage ? (
                <RepresentativeImageNotice className="mt-4 border-t border-line pt-4" />
              ) : null}
            </div>
          ) : (
            /* Visual identity without reproducing brand artwork: the product's
               own initial on the brand's accent colour. */
            isHardwareCategory(product.category.slug) && !isWideLogo(product.imageUrl) ? (
              <div className="mt-8 rounded-(--radius-lg) border border-line p-6">
                <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} ratio="16/10" />
              </div>
            ) :
            product.imageUrl ? (
              /* The product's own picture fills the panel: contained, never cropped, with only a margin round it. */
              <div
                className="mt-8 flex aspect-[16/9] max-h-[26rem] w-full items-center justify-center overflow-hidden rounded-(--radius-lg) border border-line bg-white p-4 sm:p-6"
                role="img"
                aria-label={`${product.brand.name} ${product.name}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.imageUrl}
                  alt={productImageAlt(product)}
                  className="h-full w-full object-contain"
                  decoding="async"
                  fetchPriority="high"
                />
              </div>
            ) : (
            <div className="mt-8 rounded-(--radius-lg) border border-line p-6">
              <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} ratio="16/10" />
            </div>
            )
          )}

          {product.slug === "microsoft-365-family" ? <ConsumerPlanSections name={guide?.displayName ?? product.name} /> : null}

          <div className="mt-10">
            <Tabs
              items={[
                {
                  id: "overview",
                  label: "Description",
                  content: (
                    <div className="prose-content max-w-3xl text-[16.5px]">
                      {product.description
                        .split("\n\n")
                        .map((paragraph, index) =>
                          paragraph.startsWith("## ") ? (
                            <h3 key={index}>{paragraph.slice(3)}</h3>
                          ) : (
                            <p key={index}>{withInternalLinks(paragraph)}</p>
                          ),
                        )}
                    </div>
                  ),
                },
                ...(!hardware && hasRealPrice
                  ? [
                      {
                        id: "plans",
                        label: "Plans & pricing",
                        content: (
                          <PlansTab
                            productName={guide?.displayName ?? product.name}
                            plans={product.variants.map((variant) => ({
                              name: variant.name,
                              termMonths: variant.termMonths,
                              listPriceMinor: variant.listPriceMinor,
                              salePriceMinor: variant.salePriceMinor,
                              gstRatePercent: variant.gstRatePercent,
                            }))}
                          />
                        ),
                      },
                    ]
                  : []),
                {
                  id: "features",
                  // The same list under the heading a hardware buyer is
                  // looking for. Security, manageability and durability are
                  // what separates a commercial range from a consumer one, and
                  // "Features" buries them.
                  label: hardware ? "Business features" : "Features",
                  content: (
                    <ul className="grid max-w-3xl gap-3 sm:grid-cols-2">
                      {product.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex gap-2.5 text-[16px] leading-relaxed text-ink-700"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-1.5 shrink-0 text-accent-700"
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 12 12"
                              fill="currentColor"
                            >
                              <path d="M4.7 8.6 2.2 6.1l.9-.9 1.6 1.6 4-4 .9.9z" />
                            </svg>
                          </span>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  ),
                },
                /*
                 * Specifications where a licence tab would be. Hardware has no
                 * licence terms, seats or renewal, and showing an empty
                 * "Licensing" tab on a laptop is the sort of detail that tells
                 * a buyer the catalogue was bolted together.
                 */
                ...(hardware
                  ? [
                      {
                        id: "configurations",
                        label: `Configurations (${product.variants.length})`,
                        content: (
                          <ConfigurationTable
                            configurations={product.variants}
                            productName={product.name}
                            productSlug={product.slug}
                            brandName={product.brand.name}
                          />
                        ),
                      },
                      {
                        id: "specifications",
                        label: "Specifications",
                        content: <SpecTable specs={product.specs} />,
                      },
                    ]
                  : []),
                // Software with specification rows (licence type, the options sold) shows them too.
                ...(!hardware && product.specs.length > 0
                  ? [
                      {
                        id: "specifications",
                        label: "Specifications",
                        content: <SpecTable specs={product.specs} />,
                      },
                    ]
                  : []),
                ...(hardware
                  ? []
                  : [
                      {
                        id: "licensing",
                        label: "Licensing",
                        content: (
                          <div className="max-w-3xl space-y-6">
                            {product.licensingNotes ? (
                              <div className="prose-content text-[16.5px]">
                                {product.licensingNotes
                                  .split("\n\n")
                                  .map((paragraph, index) => (
                                    <p key={index}>{paragraph}</p>
                                  ))}
                              </div>
                            ) : (
                              <p className="text-[16.5px] text-ink-600">
                                Licensing terms for this product are confirmed
                                in writing on the quotation.
                              </p>
                            )}
                            <div className="rounded-(--radius-lg) border border-line bg-surface-muted p-5">
                              <h3 className="text-[16px] font-semibold text-graphite-900">
                                Available licence options
                              </h3>
                              <ul className="mt-3 space-y-2.5">
                                {product.variants.map((variant) => (
                                  <li
                                    key={variant.sku}
                                    className="flex flex-wrap items-baseline gap-x-3 text-[15px]"
                                  >
                                    <span className="font-mono text-[13.5px] text-ink-500">
                                      {variant.sku}
                                    </span>
                                    {/* The publisher's number, or nothing — see variant-selector.tsx. */}
                                    {variant.partNumber ? (
                                      <span className="font-mono text-[13.5px] text-ink-500">
                                        {variant.partNumber}
                                      </span>
                                    ) : null}
                                    <span className="text-ink-700">
                                      {variant.name}
                                    </span>
                                    <span className="text-ink-500">
                                      {variant.seats > 1
                                        ? `${variant.seats} seats per unit`
                                        : "1 seat per unit"}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ),
                      },
                    ]),
                {
                  id: "compatibility",
                  label: "Compatibility",
                  content: (
                    <ul className="max-w-3xl space-y-2.5">
                      {product.compatibility.map((entry) => (
                        <li
                          key={entry}
                          className="flex gap-2.5 text-[16px] leading-relaxed text-ink-700"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-1.5 shrink-0 text-ink-500"
                          >
                            <svg
                              width="6"
                              height="6"
                              viewBox="0 0 6 6"
                              fill="currentColor"
                            >
                              <circle cx="3" cy="3" r="3" />
                            </svg>
                          </span>
                          {entry}
                        </li>
                      ))}
                    </ul>
                  ),
                },
                {
                  id: "delivery",
                  label: "Delivery & support",
                  content: (
                    <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
                      <div className="rounded-(--radius-lg) border border-line p-5">
                        <h3 className="text-[16px] font-semibold text-graphite-900">
                          Delivery &amp; provisioning
                        </h3>
                        <p className="mt-2 text-[16px] leading-relaxed text-ink-600">
                          {product.deliveryNotes ??
                            "Delivery timeline confirmed on your quotation."}
                        </p>
                      </div>
                      <div className="rounded-(--radius-lg) border border-line p-5">
                        <h3 className="text-[16px] font-semibold text-graphite-900">
                          Support
                        </h3>
                        <p className="mt-2 text-[16px] leading-relaxed text-ink-600">
                          {product.supportNotes ??
                            "Procurement support is included. Deployment and managed support are available separately."}
                        </p>
                        {config.email.support ? (
                          <a
                            href={`mailto:${config.email.support}`}
                            className="mt-3 inline-block text-[15px] font-medium text-accent-700 hover:underline"
                          >
                            {config.email.support}
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-32 lg:self-start">
          {hardware ? (
            <HardwareQuotePanel
              /*
               * The manufacturer's number or nothing — never the SKU.
               *
               * `sku` is this site's key, and for a build the source names no
               * number for it is a generated string like
               * `dell-poweredge-r770-c1`. Falling back to it printed that under
               * the heading "Part number", which is the site inventing a
               * manufacturer's identifier. The panel omits the row instead.
               */
              partNumber={
                product.partNumber ?? defaultVariant?.partNumber ?? null
              }
              /*
               * The lowest recorded configuration price, or null. `lowestPrice`
               * is already computed above for the structured data, so the panel
               * and the markup cannot show different figures.
               */
              fromPriceMinor={
                isQuoteOnly(product) ? null : (lowestPrice ?? null)
              }
              productName={product.name}
              productSlug={product.slug}
              brandName={product.brand.name}
              supplierName={config.entityName}
              display={await getDisplayCurrency()}
            />
          ) : (
            <VariantSelector
              display={await getDisplayCurrency()}
              variants={product.variants.map((variant) => ({
                id: variant.id,
                sku: variant.sku,
                name: variant.name,
                licenceType: variant.licenceType,
                termMonths: variant.termMonths,
                seats: variant.seats,
                currency: variant.currency,
                listPriceMinor: variant.listPriceMinor,
                salePriceMinor: variant.salePriceMinor,
                gstRatePercent: variant.gstRatePercent,
                audience: variant.audience,
                partNumber: variant.partNumber,
              }))}
              productName={product.name}
              productSlug={product.slug}
              brandName={product.brand.name}
              purchaseMode={product.purchaseMode}
              overseasCheckout={await internationalCheckoutAvailable()}
              goods={hardware || isHardwareCategory(product.category.slug) || isHardwareCategory(product.category.parent?.slug)}
            />
          )}
          <PriceTrustStrip productName={guide?.displayName ?? product.name} path={`/products/${product.slug}`} />
        </aside>
      </div>

      {/*
        The cross-sell, and the reason this catalogue is worth having.
        A buyer specifying laptops needs the licensing that goes on them, and
        this is the one moment they are thinking about it. One enquiry, one
        quotation, one purchase order is the proposition — this is where it
        stops being a slogan on the homepage and becomes a link.
      */}
      {hardware ? (
        <section className="mt-16 rounded-(--radius-lg) border border-line bg-surface-muted p-6 sm:p-8">
          <SectionHeader
            title="Complete the deployment"
            description="Devices rarely arrive alone. Licensing, security and deployment can go on the same quotation as the hardware, which means one purchase order and one invoice rather than four."
            as="h2"
            className="mb-6"
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: "/brands/microsoft", label: "Microsoft 365 and Windows" },
              {
                href: "/brands/adobe",
                label: "Adobe Acrobat and Creative Cloud",
              },
              {
                href: "/solutions/security-compliance",
                label: "Endpoint security",
              },
              { href: "/services", label: "Deployment and support" },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex h-full items-center rounded-(--radius-md) border border-line bg-white px-4 py-3 text-meta font-medium text-graphite-900 lift hover:border-graphite-300 hover:text-accent-700"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/*
        The product's own answers, or the brand's where it has none.
        
        Most of the catalogue had no FAQ section at all, while the brand behind
        it had answers already written and published on the brand page. Those
        are about the thing the buyer is here to buy, so showing them is reuse
        rather than invention.

        The heading says which it is. A brand-level answer is true of the
        programme and not necessarily of this one model, and a reader who
        cannot tell the difference has been misled by the layout — so when the
        answers belong to the brand the heading names the brand, and the
        product's own answers are never mixed in with them.
      */}
      {guide && !hardware ? (
        <ProductGuideSections
          guide={guide}
          productName={guide.displayName}
          resellerLine={
            partnerBadge ? `${partnerBadge.name} ${partnerBadge.label}` : `${product.brand.name} reseller`
          }
          certifications={certifications}
          offices={offices}
          categoryLink={categoryLink}
          brandLink={{ href: brandHubPath(product.brand.slug), label: `${product.brand.name} reseller in India` }}
          related={guideRelated.map((item) => ({ slug: item.slug, name: item.name }))}
        />
      ) : null}

      {PRODUCT_DEPTH[product.slug] ? (
        <ProductDepthSection
          name={product.name}
          depth={PRODUCT_DEPTH[product.slug]!}
          buyLine={buyLine(product.variants[0], priceLabel(product))}
        />
      ) : null}

      <CompareWith path={`/products/${product.slug}`} />
      <RelatedPages path={`/products/${product.slug}`} />

      {faqs.length > 0 ? (
        <section id="faq" className="mt-16 max-w-3xl scroll-mt-32">
          <SectionHeader
            title={
              product.faqs.length > 0
                ? "Frequently asked questions"
                : `Frequently asked questions about ${product.brand.name} licensing`
            }
            as="h2"
            className="mb-6"
          />
          <FaqList
            url={absoluteUrl(`/products/${product.slug}`)}
            items={shownFaqs.map((faq) => ({
              question: faq.question,
              answer: faq.answer,
            }))}
          />
        </section>
      ) : null}

      {isM365Product(product.slug) ? (
        <section className="mt-10 border-t border-line pt-6">
          <M365PlansLink />
        </section>
      ) : null}

      <RelatedGuides inline path={`/products/${product.slug}`} />

      {/*
        Above related products, below the FAQs. A reader who has got this far
        is deciding, and what other buyers said belongs in that decision rather
        than after the invitation to go and look at something else.
      */}
      <ReviewList reviews={reviews} summary={rating} />
      <CustomerSay productSlug={product.slug} brandSlug={product.brand.slug} className="container-page py-10" />

      {/*
        The same short form the landing pages end with, naming this product.
        "Add to enquiry" suits somebody building a list; this suits somebody
        who wants one price and would otherwise have to leave the page to ask.
      */}
      {product.slug === "autocad-lt" ? <AutoCadPicker contained={false} /> : null}

      <QuickEnquiry
        bulk
        contained={false}
        subject={product.name}
        source="product_page"
        heading={`Get a quotation for ${product.name}`}
      />

      {related.length > 0 ? (
        <section className="mt-16">
          <SectionHeader
            title="Related products"
            description={
              hardware
                ? `Other ${product.category.name.toLowerCase()} and ${product.brand.name} models.`
                : `Other licensing in ${product.category.name} and from ${product.brand.name}.`
            }
            as="h2"
            action={
              CATEGORY_LANDING[product.category.slug] ? (
                <ButtonLink href={CATEGORY_LANDING[product.category.slug]!} variant="outline" size="sm">
                  View category
                </ButtonLink>
              ) : (
                <NavButton
                  href={`/products?category=${product.category.slug}`}
                  className={buttonClass({ variant: "outline", size: "sm" })}
                >
                  View category
                </NavButton>
              )
            }
          />
          <ProductGrid products={related} />
        </section>
      ) : null}

      {/*
        Product structured data only where there is a real price to put in its Offer.
        Search Console reports "either offers, review, or aggregateRating should be
        specified" for a Product with none of them, and a product page that shows
        "Price on request" has no honest offer to declare. The visible text stays;
        the markup goes. Nothing here may invent a price to satisfy the validator.
      */}
      {/*
        Only a priced product carries a Product entry. Google's product snippet rules need at least one of offers, review or
        aggregateRating, so a product quoted on request would be reported as an invalid item; it keeps its page, breadcrumb
        and FAQ markup and gains Product markup when a catalogue price is added.
      */}
      {productSchema.offers ? <JsonLd data={productSchema} /> : null}
      {/* When this page was last changed, in the schema as well as on the page. */}
      {(hasRealPrice || guide?.whatIs || answerFor(`/products/${product.slug}`)) && !hardware ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: product.name,
            url: absoluteUrl(`/products/${product.slug}`),
            dateModified: lastUpdated.toISOString(),
          }}
        />
      ) : null}
    </div>
  );
}
