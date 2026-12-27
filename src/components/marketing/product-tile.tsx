import { regionForRender } from "@/lib/region-server";
import Link from "next/link";

import { headlineVariant } from "@/lib/catalogue/headline-price";
import { BrandLogoFrame } from "@/components/catalogue/brand-logo-frame";
import { RatingSummary } from "@/components/reviews/stars";
import { productImageAlt } from "@/lib/catalogue/image-alt";
import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import { SHOW_LIST_PRICE_DISCOUNTS, discountPercent, effectivePriceMinor } from "@/lib/money";
import {
  annualPriceParts,
  isAnnualPerUser,
  seatUnit,
  showPrice,
  statesTaxSeparately,
  type PriceDisplay,
} from "@/lib/price-display";
import type { ProductListItem } from "@/lib/queries/catalogue";
import type { Aggregate } from "@/lib/reviews";
import { brandPagePath } from "@/lib/brand-hubs";

/**
 * The shopping tile used in the homepage shelves: a logo area, the brand in
 * small capitals, the name, stars where there are reviews, the price, and one
 * full-width strip along the bottom.
 *
 * It states only what the catalogue records. A struck-through list price and
 * "Save n%" appear only when the variant really carries a lower sale price and
 * the product is not quote-only; every other tile says what it is — "Get a
 * quote" where there is no price, "View details" where there is one. The price
 * wording is the card's own (`annualPriceParts`, `showPrice`), so a tile and a
 * card beside it cannot disagree.
 */
export function ProductTile({
  product,
  display,
  rating,
}: {
  product: ProductListItem;
  display?: PriceDisplay;
  rating?: Aggregate | null;
}) {
  const variant = headlineVariant(product.variants) ?? product.variants[0];
  const quoteOnly = isQuoteOnly(product);
  const unit = variant ? effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) : 0;
  const priced = !quoteOnly && variant != null && unit > 0;
  const saving = SHOW_LIST_PRICE_DISCOUNTS && priced && variant ? discountPercent(variant.listPriceMinor, variant.salePriceMinor) : null;

  let amount = "";
  let rest = "";
  if (priced && variant) {
    const parts =
      statesTaxSeparately(display) && isAnnualPerUser(variant)
        ? annualPriceParts(unit, variant.currency, seatUnit(product.brand.slug))
        : null;
    amount = parts ? parts.amount : showPrice(unit, variant.gstRatePercent, display);
    rest = parts ? parts.rest : statesTaxSeparately(display) ? `+ GST (${variant.gstRatePercent}%)` : "";
  }
  const listLine =
    saving && variant && !(statesTaxSeparately(display) && isAnnualPerUser(variant))
      ? showPrice(variant.listPriceMinor, variant.gstRatePercent, display)
      : null;

  return (
    <article className="tile-hover group flex w-[15.5rem] self-stretch shrink-0 snap-start flex-col overflow-hidden rounded-(--radius-lg) border border-line bg-white shadow-sm transition-shadow hover:shadow-md sm:w-[16.5rem]">
      <Link
        href={`/products/${product.slug}`}
        aria-hidden="true"
        tabIndex={-1}
        className="relative flex h-44 items-center justify-center border-b border-line bg-white p-3"
      >
        {product.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={product.imageUrl}
            alt={productImageAlt(product)}
            width={400}
            height={260}
            className="tile-img h-full w-full object-contain"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} />
        )}
        {saving ? (
          <span className="absolute left-3 top-3 rounded-full bg-danger-600 px-2 py-0.5 text-label font-semibold text-white">
            {saving}% off
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link
          href={brandPagePath(product.brand.slug)}
          className="inline-flex min-h-6 items-center text-label font-semibold uppercase tracking-wide text-ink-500 hover:text-shop-blue-700"
        >
          {product.brand.name}
        </Link>
        <h3 className="mt-1 text-[16.5px] font-semibold leading-snug text-graphite-900">
          <Link href={`/products/${product.slug}`} className="clamp-2 inline-block min-h-6 py-0.5 hover:text-shop-blue-700">
            {product.name}
          </Link>
        </h3>
        {rating ? <RatingSummary average={rating.average} count={rating.count} className="mt-2" /> : null}
        <p className="mt-auto pt-3 text-[16.5px] font-bold text-graphite-900">
          {priced ? (
            <>
              {listLine ? <span className="mr-1.5 text-meta font-normal text-ink-500 line-through">{listLine}</span> : null}
              {amount}
              {rest ? <span className="ml-1 text-label font-normal text-ink-600">{rest}</span> : null}
            </>
          ) : (
            regionForRender() === "AE" ? "Request a quote in AED" : "Price on request"
          )}
        </p>
      </div>

      <Link
        href={priced ? `/products/${product.slug}` : `/products/${product.slug}#quote`}
        className="flex h-10 items-center justify-center bg-shop-green-600 transition-colors duration-150 text-label font-bold uppercase tracking-wide text-white hover:bg-shop-green-700 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white"
      >
        {saving ? `Save up to ${saving}%` : priced ? "View details" : "Get a quote"}
        <span aria-hidden="true" className="arrow-shift ml-1.5">&rarr;</span>
      </Link>
    </article>
  );
}
