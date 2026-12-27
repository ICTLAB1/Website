import { regionForRender } from "@/lib/region-server";
import { QuoteJumpLink } from "@/components/pricing/quote-jump-link";

/**
 * "Buying for your team?" — the reason to ask rather than buy elsewhere.
 *
 * Placed once after the pricing on a product page and once directly above the
 * quote form. Four statements about how this business buys for a team, and no
 * figure: nothing here promises a discount or a percentage. The button goes to
 * the page's own quote form with the product already chosen.
 */

const POINTS = [
  "Partner pricing for 5+ licences",
  "Free setup & migration help",
  "GST invoice + licence documentation",
  "One point of contact for renewals",
] as const;

export function TeamQuoteBlock({ product }: { product?: string }) {
  const points = POINTS.map((point) => (regionForRender() === "AE" && /GST/.test(point) ? "Licence documentation with every order" : point));
  return (
    <section aria-labelledby="team-quote-heading" className="container-page py-6 lg:py-8">
      <div className="rounded-(--radius-lg) border border-accent-200 bg-accent-50 p-5 sm:p-7">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <h2 id="team-quote-heading" className="text-[1.25rem] font-bold text-graphite-900">
              Buying for your team?
            </h2>
            <ul className="mt-3 grid gap-x-8 gap-y-2 text-[16.5px] text-ink-700 sm:grid-cols-2">
              {points.map((point) => (
                <li key={point} className="flex gap-2">
                  <span aria-hidden="true" className="text-accent-700">✓</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
          <QuoteJumpLink product={product}>Get my company quote</QuoteJumpLink>
        </div>
      </div>
    </section>
  );
}
