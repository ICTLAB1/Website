import { uaeLinkable } from "@/lib/region";
import { regionForRender } from "@/lib/region-server";
import { statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import Link from "next/link";

import { COMPARE_WITH, PUBLISHER_LINES } from "@/lib/content/page-upgrades";
import { priceListReviewedLabel } from "@/lib/price-review";
import { currentCertifications } from "@/lib/queries/certifications";

/** "Source: TechZoid price list, last reviewed 7 December 2026." Shown under every price table. */
export function PriceSourceNote({ className, display }: { className?: string; display?: PriceDisplay }) {
  // Outside rupees the figures are converted all-in amounts, so "exclude 18% GST" would be false of them.
  if (!statesTaxSeparately(display)) {
    return (
      <p className={className ?? "mt-3 text-meta text-ink-500"}>
        Indicative prices, converted from our rupee price list (last reviewed {priceListReviewedLabel()}) at the rate we publish. A written
        quotation fixes the final price. Orders are placed and invoiced in Indian rupees.
      </p>
    );
  }
  if (regionForRender() === "AE") {
    return (
      <p className={className ?? "mt-3 text-meta text-ink-500"}>
        Prices are per user (or per device where stated) and exclude 5% UAE VAT. Source: TechZoid price list, last reviewed {priceListReviewedLabel()}. A written
        quotation fixes the final price.
      </p>
    );
  }
  return (
    <p className={className ?? "mt-3 text-meta text-ink-500"}>
      Prices are per user (or per device where stated) and exclude 18% GST; the GST-inclusive figure is shown beside each. Source: TechZoid
      price list, last reviewed {priceListReviewedLabel()}. A written quotation fixes the final price.
    </p>
  );
}

/** "Compare with": the matching guides, then two or three sibling products. Renders nothing for a page with no entry. */
export function CompareWith({ path, className }: { path: string; className?: string }) {
  const found = COMPARE_WITH[path];
  if (!found) return null;
  const uae = regionForRender() === "AE";
  const entry = uae
    ? {
        ...found,
        guides: found.guides.filter((link) => uaeLinkable(link.href)),
        products: found.products.filter((link) => uaeLinkable(link.href)),
      }
    : found;
  if (entry.guides.length === 0 && entry.products.length === 0) return null;
  return (
    <section aria-labelledby="compare-with" className={className ?? "mt-12 max-w-3xl"}>
      <h2 id="compare-with" className="text-[1.6rem] font-bold text-graphite-900">
        Compare with
      </h2>
      {entry.guides.length > 0 ? (
        <>
          <h3 className="mt-4 text-[1.05rem] font-semibold text-graphite-900">Guides</h3>
          <ul className="prose-content mt-2 text-[17.5px]">
            {entry.guides.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>: {link.note}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {entry.products.length > 0 ? (
        <>
          <h3 className="mt-4 text-[1.05rem] font-semibold text-graphite-900">Similar products</h3>
          <ul className="prose-content mt-2 text-[17.5px]">
            {entry.products.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>: {link.note}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

/**
 * "Why buy from TechZoid" for pages that do not already carry the product-page version (the category
 * pages and the Microsoft 365 article). The facts are the ones the business has confirmed: the partner
 * lines for the publishers on that page, GeM registration, the ISO certifications held (read from the
 * certification records, so a lapsed one disappears), GST invoice, India-based support and the Delhi office.
 */
export async function WhyBuyTechZoid({ path, title, className }: { path: string; title?: string; className?: string }) {
  const lines = PUBLISHER_LINES[path];
  if (!lines) return null;
  const certifications = (await currentCertifications()).map((row) => row.standard);
  return (
    <section aria-labelledby="why-techzoid" className={className ?? "mt-12 max-w-3xl"}>
      <h2 id="why-techzoid" className="text-[1.6rem] font-bold text-graphite-900">
        {title ?? "Why buy from TechZoid"}
      </h2>
      <ul className="prose-content mt-4 text-[17.5px]">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
        {regionForRender() === "AE" ? null : (
          <li>
            GeM-registered seller (see our <Link href="/gem-software-supplier">GeM supplier page</Link>)
          </li>
        )}
        {certifications.length > 0 ? <li>{certifications.join(", ")} certified</li> : null}
        <li>{regionForRender() === "AE" ? "A UAE VAT invoice on every order" : "A GST invoice on every order, with the input credit claimable"}</li>
        <li>{regionForRender() === "AE" ? "Support from our Ajman Free Zone office" : "India-based support from our New Delhi office"}</li>
        <li>Orders raised against your purchase order, on a written quotation</li>
      </ul>
    </section>
  );
}
