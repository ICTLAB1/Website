import { uaeText } from "@/lib/uae-wording";
import { regionForRender } from "@/lib/region-server";
import { BUY_BUTTON_LABEL, buyHref } from "@/lib/checkout";
import { headlineVariant } from "@/lib/catalogue/headline-price";
import { BrandLogoFrame } from "@/components/catalogue/brand-logo-frame";
import { resolveProductPhoto } from "@/lib/representative-image";
import { isDirectlyPurchasable } from "@/lib/catalogue/audience";
import Link from "next/link";
import { RevealGroup } from "@/components/motion/reveal";
import { Badge } from "@/components/ui/badge";
import { AddToEnquiryButton } from "@/components/enquiry/add-to-enquiry-button";
import { SHOW_LIST_PRICE_DISCOUNTS, discountPercent, effectivePriceMinor, formatTerm } from "@/lib/money";
import {
  annualPriceParts,
  isAnnualPerUser,
  seatUnit,
  showPrice,
  statesTaxSeparately,
  type PriceDisplay,
} from "@/lib/price-display";
import { ApproxPriceMarker } from "@/components/pricing/price-disclaimer";
import { ListingBuy, type ListingOption } from "@/components/catalogue/listing-buy";
import { getDisplayCurrency } from "@/lib/display-currency";
import { internationalCheckoutAvailable } from "@/lib/international-availability";
import { humanise } from "@/lib/utils";
import { hardwareClassLabel, isHardware } from "@/lib/catalogue/hardware";
import { productImageAlt } from "@/lib/catalogue/image-alt";
import {
  DIRECT_PURCHASE_ENABLED,
  isQuoteOnly,
  TENTATIVE_PRICE_SHORT,
} from "@/lib/catalogue/quote-only";
import { ProductPhoto } from "@/components/catalogue/product-photo";
import type { ProductListItem } from "@/lib/queries/catalogue";
import { ratingsForProducts } from "@/lib/queries/reviews";
import { RatingSummary } from "@/components/reviews/stars";
import type { Aggregate } from "@/lib/reviews";
import { brandPagePath } from "@/lib/brand-hubs";

/**
 * Catalogue product card.
 *
 * Shows brand, name, SKU, licence type, term, price and the GST position, and
 * offers both "View details" and a direct add to the enquiry basket.
 */
export function ProductCard({
  product,
  display,
  rating,
  layout = "card",
  overseasCheckout = false,
}: {
  product: ProductListItem;
  /** Stripe card checkout for buyers outside India is available (decided on the server). */
  overseasCheckout?: boolean;
  /**
   * "listing" is the catalogue's shopping card: logo tile, SKU and segment, a
   * quantity box, a term-and-price dropdown and an add button. It applies only
   * to a priced software product; hardware and quote-only products keep the
   * card below, because there is no price or term to choose.
   */
  layout?: "card" | "listing";
  /**
   * The currency this visitor is reading in. Optional so the many callers that
   * only ever show rupees need not thread it through; absent means rupees.
   */
  display?: PriceDisplay;
  /**
   * The star summary, when the caller has loaded one. Optional and absent by
   * default: a card that fetched its own would issue a query per card, and
   * `RatingSummary` renders nothing at all for a product with no reviews, so a
   * caller that does not pass it loses nothing but the stars.
   */
  rating?: Aggregate | null;
}) {
  const variant = headlineVariant(product.variants) ?? product.variants[0];
  /* The product's number, or this build's, or none. Never the SKU — see below. */
  const partNumber = product.partNumber ?? variant?.partNumber ?? null;
  const price = variant
    ? effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor)
    : 0;
  const saving =
    SHOW_LIST_PRICE_DISCOUNTS && variant
      ? discountPercent(variant.listPriceMinor, variant.salePriceMinor)
      : null;
  const hardware = isHardware(product);
  const hardwarePhoto = resolveProductPhoto(product);

  /*
   * The catalogue quotes rather than prices, and the decision is not this
   * component's to make — see `lib/catalogue/quote-only`, which every surface
   * asks. A card that worked it out for itself is a card that can disagree
   * with the listing beside it.
   */
  const quoteOnly = isQuoteOnly(product);
  const onUae = regionForRender() === "AE";
  /*
   * An annual per-user price, in rupees, is shown in the one wording
   * ("₹2,040 /user/year (≈ ₹170/month) + GST"). A converted figure keeps its own
   * all-in form, and a variant that is billed monthly or sold once is never
   * divided or relabelled.
   */
  const annual =
    !quoteOnly && variant && statesTaxSeparately(display) && isAnnualPerUser(variant)
      ? annualPriceParts(price, variant.currency, seatUnit(product.brand.slug))
      : null;
  /*
   * A price on the card is not an offer to check out from the card. See
   * `DIRECT_PURCHASE_ENABLED` — the "Buy now" link below is gated on it
   * independently of whether a figure is shown, so the two decisions
   * (show a price / accept a card for it) cannot be conflated by a future
   * edit that only looks at `quoteOnly`.
   */
  /*
   * Only where /buy would actually take the order: the product's mode permits it
   * (an ENQUIRY product 404s there) and the variant is one a customer may buy
   * directly. `/buy` and the orders API re-check both on the server; this keeps a
   * card from linking to a page that would refuse.
   */
  const canBuyDirect =
    DIRECT_PURCHASE_ENABLED &&
    !hardware &&
    !quoteOnly &&
    variant != null &&
    product.purchaseMode !== "ENQUIRY" &&
    isDirectlyPurchasable(variant.audience);

  /*
   * Hardware and licensing on one card.
   *
   * The differences are narrow and worth keeping in one component: a
   * photograph, and series and form factor where a licence type and term would
   * be. Everything else — the brand line, the name, the description, the
   * enquiry button — is identical, and a second card component would be two
   * copies of that drifting apart. The homepage, brand pages and search results
   * all render mixed grids, so this has to hold both anyway.
   */
  if (layout === "listing" && !hardware && !quoteOnly && variant && price > 0) {
    /* One segment per card: a commercial and an education price are different
       entitlements, not alternatives to choose between. */
    const options: ListingOption[] = product.variants
      .filter((v) => v.audience === variant.audience)
      .map((v) => {
        const unit = effectivePriceMinor(v.listPriceMinor, v.salePriceMinor);
        const perUser = statesTaxSeparately(display) && isAnnualPerUser(v);
        const parts = perUser ? annualPriceParts(unit, v.currency, seatUnit(product.brand.slug)) : null;
        const amount = parts ? parts.amount : showPrice(unit, v.gstRatePercent, display);
        const rest = parts
          ? parts.rest
          : `${statesTaxSeparately(display) ? `+ GST (${v.gstRatePercent}%)` : ""}${v.seats > 1 ? ` · ${v.seats} seats` : " · per seat"}`.trim();
        return {
          sku: v.sku,
          variantName: v.name,
          label: formatTerm(v.termMonths),
          amount,
          rest,
          // The UAE site sends no rupee figure to the browser: the line carries no price and says AED.
          unitPriceMinor: !onUae && unit > 0 ? unit : null,
          currency: onUae ? "AED" : v.currency,
        };
      });
    return (
      <article className="card-hover flex h-full flex-col rounded-(--radius-lg) border border-line bg-white p-5">
        <div className="flex h-44 w-full items-center justify-center rounded-(--radius-md) border border-line bg-white p-2">
          {product.imageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={product.imageUrl} alt={productImageAlt(product)} width={400} height={260} className="tile-img h-full w-full object-contain" loading="lazy" decoding="async" />
          ) : (
            <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} ratio="fill" />
          )}
        </div>
        <Link
          href={brandPagePath(product.brand.slug)}
          className="mt-3 text-label font-semibold uppercase tracking-wide text-accent-700 hover:underline"
        >
          {product.brand.name}
        </Link>
        <h3 className="mt-4 text-body font-semibold leading-snug text-graphite-900">
          <Link href={`/products/${product.slug}`} className="hover:text-accent-700">
            {product.name}
          </Link>
        </h3>
        {rating ? <RatingSummary average={rating.average} count={rating.count} className="mt-2" /> : null}
        <dl className="mt-3 space-y-1 text-label text-ink-600">
          <div className="flex gap-2">
            <dt className="shrink-0 font-semibold text-ink-700">SKU ID:</dt>
            <dd className="min-w-0 truncate font-mono">{variant.sku}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="shrink-0 font-semibold text-ink-700">Segment:</dt>
            <dd>{variant.audience === "EDUCATION" ? "Education" : "Commercial"}</dd>
          </div>
        </dl>
        <ListingBuy
          productSlug={product.slug}
          productName={product.name}
          brandName={product.brand.name}
          options={options}
          overseasBuy={overseasCheckout && canBuyDirect}
        />
        <Link
          href={`/products/${product.slug}`}
          className="mt-3 text-label font-medium text-accent-700 hover:underline"
        >
          View details
        </Link>
      </article>
    );
  }

  return (
    <article className="card-hover group flex h-full flex-col rounded-(--radius-lg) border border-line bg-white">
      {!hardware && product.imageUrl ? (
        <div className="flex h-44 items-center justify-center border-b border-line bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl ?? ""}
            alt={productImageAlt(product)}
            width={400}
            height={260}
            className="tile-img h-full w-full object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : null}
      {!hardware && !product.imageUrl ? (
        <div className="border-b border-line p-4">
          <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} />
        </div>
      ) : null}
      {hardware && !hardwarePhoto.src ? (
        <div className="border-b border-line p-4">
          <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} />
        </div>
      ) : null}
      {hardware && hardwarePhoto.src ? (
        <div className="border-b border-line p-4 pb-0">
          <ProductPhoto
            src={product.imageUrl}
            formFactor={product.formFactor}
            alt={productImageAlt(product)}
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={brandPagePath(product.brand.slug)}
            className="text-label font-semibold uppercase tracking-wide text-accent-700 hover:underline"
          >
            {product.brand.name}
          </Link>
          {/*
            No discount badge where there is no price to discount.

            "5% off" beside "Price on enquiry" is a discount percentage with
            nothing to apply it to — a figure a buyer can hold you to, on a card
            that otherwise says the price is quoted. It uses the same
            `quoteOnly` the rest of the card asks, so a hardware SKU or an
            enquiry-only row never shows a saving even though the underlying
            list and sale prices exist on every row regardless.
          */}
          {!quoteOnly && saving ? (
            <Badge tone="success">{saving}% off</Badge>
          ) : null}
        </div>

        <h3 className="mt-2 flex items-start gap-2 text-body font-semibold leading-snug text-graphite-900">
          {/*
            The application icon, beside the name rather than above the card.
            
            A licence had no image at all before this: the photo frame above is
            drawn for hardware only, and the representative-illustration system
            answers by form factor, which a licence does not have. So an Adobe
            card sat in a grid beside hardware carrying photographs with nothing
            but a title.

            Beside the name and small, for two reasons. The frame above is a
            product photograph and these are 18-pixel marks — put one in there
            and it is either lost in white space or enlarged into a blur. And it
            is where the publisher's own catalogue puts it, which is where a
            buyer who has seen that catalogue will look.

            The alt is "<product> logo", not the bare name: the name is the next
            thing in the same heading, and the bare name would be read twice.
          */}
          <Link
            href={`/products/${product.slug}`}
            className="hover:text-accent-700"
          >
            {/* Stretching the link would swallow the buttons below, so the
                anchor stays on the title only. */}
            {product.name}
          </Link>
        </h3>

        {/*
          Directly under the name, where a shopper looks for it — and rendered
          only when there is something to render. `RatingSummary` returns null
          for an unreviewed product rather than an empty row of stars, which
          would read as a bad product rather than an unrated one.
        */}
        {rating ? (
          <RatingSummary
            average={rating.average}
            count={rating.count}
            className="mt-2"
          />
        ) : null}

        <p className="clamp-2 mt-2 text-meta leading-relaxed text-ink-600">
          {regionForRender() === "AE" ? uaeText(product.shortDescription, { closer: false }) : product.shortDescription}
        </p>

        {hardware ? (
          <dl className="mt-4 space-y-1 text-label">
            {product.series ? (
              <div className="flex gap-2">
                <dt className="w-20 shrink-0 text-ink-500">Series</dt>
                <dd className="text-ink-600">{product.series}</dd>
              </div>
            ) : null}
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-500">Type</dt>
              <dd className="text-ink-600">
                {hardwareClassLabel(product.formFactor!)}
              </dd>
            </div>
            {/*
              The manufacturer's number, or no row at all — never the SKU.
              
              This printed `variant.sku`, which is this site's internal key and
              for a build is a generated string: every HPE and Dell card read
              "Part no. hpe-proliant-dl380-gen11-c1". Under that heading it is
              the site inventing a manufacturer's identifier, and a buyer who
              searches for it finds nothing or, worse, somebody else's product.

              `HardwareQuotePanel` already states this rule and omits the row;
              the card was the surface that had not been told. Most records
              carry no part number today, so the row disappears from most
              cards — which is the correct outcome, because an omitted field is
              honest and a wrong identifier is not.
            */}
            {partNumber ? (
              <div className="flex gap-2">
                <dt className="w-20 shrink-0 text-ink-500">Part no.</dt>
                {/*
                  `min-w-0` is what makes `truncate` work here. A flex item
                  defaults to `min-width: auto`, so an unbreakable string — a
                  part number is exactly that — grows the row past its container
                  however much overflow is hidden. Two pixels of sideways scroll
                  on a phone, from one card in a grid of six.
                */}
                <dd className="min-w-0 truncate font-mono text-ink-600">
                  {partNumber}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : variant ? (
          <dl className="mt-4 space-y-1 text-label">
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-500">SKU</dt>
              <dd className="min-w-0 truncate font-mono text-ink-600">
                {variant.sku}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-500">Licence</dt>
              <dd className="text-ink-600">{humanise(variant.licenceType)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-500">Term</dt>
              <dd className="text-ink-600">{formatTerm(variant.termMonths)}</dd>
            </div>
          </dl>
        ) : null}

        <div className="mt-auto pt-5">
          {quoteOnly ? (
            <p className="text-body font-semibold text-graphite-900">
              {regionForRender() === "AE" ? "Request a quote" : hardware ? "Request a quote" : "Price on enquiry"}
              <span className="mt-0.5 block text-label font-normal text-ink-500">
                {regionForRender() === "AE"
                  ? "Excludes 5% UAE VAT"
                  : hardware
                  ? "Priced to your configuration and quantity"
                  : "Quoted against your configuration"}
              </span>
            </p>
          ) : (
            <p className="flex flex-wrap items-baseline gap-2">
              {annual ? (
                <span className="text-graphite-900">
                  <span className="text-subsection font-semibold">{annual.amount}</span>{" "}
                  <span className="text-meta font-medium">{annual.rest}</span>
                </span>
              ) : (
                <span className="text-subsection font-semibold text-graphite-900">
                  {showPrice(price, variant!.gstRatePercent, display)}
                </span>
              )}
              {saving ? (
                <span className="text-meta text-ink-500 line-through">
                  {showPrice(
                    variant!.listPriceMinor,
                    variant!.gstRatePercent,
                    display,
                  )}
                </span>
              ) : null}
              {/*
                "Indicative" belongs on the card, not only on the pages that
                happen to carry a note. The catalogue and the product page both
                explain that a price is confirmed on a written quotation — but
                this card also appears in home-page grids, on brand pages and on
                service pages, where nothing around it says so.
              */}
              <span className="w-full text-label text-ink-500">
                {/*
                  The GST wording appears in rupees only.
                  A converted figure is the whole amount owed, so carrying
                  "excl. GST" across would state the opposite of what the number
                  is. It is removed rather than replaced: one figure, and no
                  claim about tax in either direction.
                */}
                <ApproxPriceMarker />
                {annual
                  ? null
                  : (
                    <>
                      {statesTaxSeparately(display)
                        ? `, excl. GST (${variant!.gstRatePercent}%)`
                        : ""}{" "}
                      &middot;{" "}
                      {variant!.seats > 1 ? `${variant!.seats} seats` : "per seat"}
                    </>
                  )}
                {/*
                  The short form of the shared note. A card in a grid of
                  twenty-four has no room for the full sentence, and the full
                  sentence repeated twenty-four times is how small print stops
                  being read — but the one thing a buyer can act on belongs
                  here, because this card also appears on the home page, on
                  brand pages and on service pages, where nothing around it
                  invites them to ask.
                */}
                {" · "}
                {TENTATIVE_PRICE_SHORT}
                {canBuyDirect ? (
                  <>
                    {" · "}
                    <Link
                      href={buyHref(variant!.sku)}
                      rel="nofollow"
                      prefetch={false}
                      className="font-medium text-accent-700 underline underline-offset-2"
                    >
                      {BUY_BUTTON_LABEL}
                    </Link>
                  </>
                ) : null}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-t border-line p-3">
        <Link
          href={`/products/${product.slug}`}
          className="inline-flex h-10 flex-1 items-center justify-center rounded-(--radius-md) border border-line-strong text-meta font-medium text-graphite-900 hover:border-graphite-400 hover:bg-graphite-50"
        >
          View details
        </Link>
        {variant ? (
          <AddToEnquiryButton
            line={{
              sku: variant.sku,
              productSlug: product.slug,
              productName: product.name,
              brandName: product.brand.name,
              variantName: variant.name,
              /*
                No price into the basket for a row that has none to give — the
                same `quoteOnly` test as the badge above, so hardware and
                enquiry-only rows carry nothing into local storage or the
                enquiry the customer submits, while a priced software row
                carries the indicative figure it is showing on the card.
              */
              unitPriceMinor: onUae || quoteOnly || price <= 0 ? null : price,
              currency: onUae ? "AED" : variant.currency,
            }}
            compact
          />
        ) : null}
      </div>
    </article>
  );
}

/**
 * The shared product grid.
 *
 * Cards reveal in a short stagger. The stagger is capped inside `RevealGroup`
 * so a full catalogue page does not leave the last card waiting noticeably
 * after the first - a stagger that scales with list length stops reading as
 * polish and starts reading as slowness.
 */
/**
 * A grid of cards, priced in whatever currency the visitor is reading.
 *
 * The currency is resolved here rather than passed in. Five pages render this
 * grid today and any of them could have been given the prop and forgotten —
 * and a page that forgot would show rupee figures under a dollar sign, which
 * is a worse failure than not offering the currency at all. Reading it here
 * makes that unrepresentable, and costs nothing: `getDisplayCurrency` is
 * request-cached, so a page with three grids on it still reads the cookie once.
 */
export async function ProductGrid({
  products,
  layout = "card",
}: {
  products: ProductListItem[];
  layout?: "card" | "listing";
}) {
  const [display, ratings, overseasAvailable] = await Promise.all([
    getDisplayCurrency(),
    // One grouped query for the whole grid rather than one per card.
    ratingsForProducts(products.map((product) => product.id)),
    internationalCheckoutAvailable(),
  ]);

  return (
    /*
     * `grid-cols-1` is not redundant.
     *
     * With no column class at the base width the grid has no explicit template,
     * so the implicit column is sized `auto` — which means max-content, and a
     * card wide enough pushes the track past its container. Tailwind's
     * `grid-cols-*` expand to `repeat(n, minmax(0, 1fr))`, and it is the
     * `minmax(0, …)` that caps it. Software cards happened to fit; hardware
     * cards, which carry a photograph, did not, and the page scrolled two
     * pixels sideways on a phone.
     */
    <RevealGroup
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      step={50}
      max={200}
    >
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          display={display}
          rating={ratings.get(product.id) ?? null}
          layout={layout}
          /* Only for a visitor reading in dollars or dirhams: rupee readers buy by quotation. */
          overseasCheckout={overseasAvailable && !statesTaxSeparately(display) && regionForRender() !== "AE"}
        />
      ))}
    </RevealGroup>
  );
}
