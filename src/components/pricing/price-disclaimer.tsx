import { statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { cn } from "@/lib/utils";

/** A small "i" in a circle. Inline SVG: this site loads no icon library. */
function Info({ className }: { className?: string; "aria-hidden"?: "true" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
      <circle cx="10" cy="10" r="8" />
      <path d="M10 9v5M10 6.2v.1" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The one statement about what a published price is.
 *
 * Shown directly under every price list and pricing table, and once beside the
 * quote form — not tucked in the footer, because it has to be read at the
 * moment the figure is. It replaces the old "Tentative price" labels, which
 * said a number might change and gave a buyer nothing to do about it; this says
 * why it can differ and what to do: ask for a written quote.
 *
 * The last sentence is a link to the page's own quote form (`#quote`), which
 * every landing and product page carries.
 *
 * 14px minimum and ink-700 on the page's own ground: small, but readable —
 * not the grey-on-grey of small print.
 */

export const PRICE_DISCLAIMER_LEAD = "Indicative prices.";
export const PRICE_DISCLAIMER_BODY =
  "The prices shown are approximate list prices, excluding GST. Your final price may differ based on the number of licences, licence term, any current offers, and price changes by Microsoft, Adobe or Autodesk.";
export const PRICE_DISCLAIMER_CTA = "Get a written quote for your exact requirement — usually within one working day.";

/** The whole text as one string: for tooltips and for tests. */
export const PRICE_DISCLAIMER_TEXT = `${PRICE_DISCLAIMER_LEAD} ${PRICE_DISCLAIMER_BODY} ${PRICE_DISCLAIMER_CTA}`;

/** The shorter note under the quote form, where the page above it already says how quoting works. */
export const PRICE_DISCLAIMER_SHORT_BODY = "List prices excluding GST; your final price depends on licences and term.";
export const PRICE_DISCLAIMER_SHORT_CTA = "Get a written quote.";

export const UAE_PRICE_DISCLAIMER =
  "Every product is quoted in AED on request. Quotations exclude 5% UAE VAT, and the final price depends on licences and term.";

export function PriceDisclaimer({
  className,
  short = false,
  display,
  uae = false,
}: {
  className?: string;
  short?: boolean;
  display?: PriceDisplay;
  /** The UAE site: no rupee or GST wording, a request for a quote in AED. */
  uae?: boolean;
}) {
  if (uae) {
    return (
      <p
        data-price-disclaimer
        className={cn("mt-6 flex max-w-3xl items-start gap-2.5 text-[16px] leading-relaxed text-ink-700", className)}
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" />
        <span>
          {UAE_PRICE_DISCLAIMER}{" "}
          <a href="#quote" className="font-medium text-accent-700 underline underline-offset-2 hover:text-accent-800">
            Request a quote in AED.
          </a>
        </span>
      </p>
    );
  }
  // A converted figure is an all-in amount, so "excluding GST" would be false of it (see lib/currency.ts).
  const converted = !statesTaxSeparately(display);
  const body = short ? PRICE_DISCLAIMER_SHORT_BODY : PRICE_DISCLAIMER_BODY;
  const text = converted ? body.replace("excluding GST", "converted from our rupee price list") : body;
  return (
    <p
      data-price-disclaimer
      className={cn("mt-6 flex max-w-3xl items-start gap-2.5 text-[16px] leading-relaxed text-ink-700", className)}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" />
      <span>
        <strong className="font-semibold text-graphite-900">{PRICE_DISCLAIMER_LEAD}</strong> {text}{" "}
        <a href="#quote" className="font-medium text-accent-700 underline underline-offset-2 hover:text-accent-800">
          {short ? PRICE_DISCLAIMER_SHORT_CTA : PRICE_DISCLAIMER_CTA}
        </a>
      </span>
    </p>
  );
}

/**
 * "Approx. price", with the disclaimer as its tooltip.
 *
 * The native `title` is the tooltip; it is also reachable by keyboard focus and
 * announced through `aria-label`. On a phone, where there is no hover, the same
 * text is printed under the price list, which is why this marker is the short
 * form and not the only copy.
 */
export function ApproxPriceMarker({ className }: { className?: string }) {
  return (
    <span
      tabIndex={0}
      title={PRICE_DISCLAIMER_TEXT}
      aria-label={`Approx. price. ${PRICE_DISCLAIMER_TEXT}`}
      className={cn("inline-flex items-center gap-1 whitespace-nowrap font-medium text-ink-700", className)}
    >
      Approx. price
      <Info className="h-3.5 w-3.5 text-accent-700" />
    </span>
  );
}
