import { regionForRender } from "@/lib/region-server";
import type { Metadata } from "next";

import { BulkQuoteForm } from "@/components/enquiry/bulk-quote-form";
import { PriceDisclaimer } from "@/components/pricing/price-disclaimer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { whatsappHref } from "@/lib/product-context";
import { REPLY_WITHIN_LABEL } from "@/lib/reply-time";
import { buildMetadata } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Bulk software licence quote (50+ seats)",
  description:
    "Ask for a quotation for 50 or more software licences. Partner pricing, GST invoice and one point of contact for renewals. We reply within one working day.",
  path: "/get-a-quote/bulk",
  // A form people reach from the product pages and from adverts, not a page to rank.
  noIndex: true,
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

/**
 * The bulk quote form on a page of its own, for 50 seats and up.
 *
 * Same component as the foot of every product page, so a lead from here is the
 * same lead: same reference, same CRM record, same conversion event. The
 * product is left blank; the buyer searches for it.
 */
export default async function BulkQuotePage() {
  const config = await getSiteConfig();
  const wa = whatsappHref(config.phone.sales, "a bulk licence order", "/get-a-quote/bulk");

  return (
    <div className="container-page py-8 lg:py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Bulk quote" }]} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-12">
        <div>
          <h1 className="text-[1.75rem] font-bold leading-tight text-graphite-900">Bulk licence quote</h1>
          <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">
            Buying 50 or more seats? Tell us the product, how many seats and for how long. We reply within{" "}
            {REPLY_WITHIN_LABEL} with an itemised quotation{regionForRender() === "AE" ? " in AED." : ", and a GST invoice follows the order."}
          </p>
          <ul className="mt-5 space-y-2 text-[16.5px] text-ink-700">
            {["Partner pricing for large teams", "Free setup & migration help", "One point of contact for renewals"].map(
              (point) => (
                <li key={point} className="flex gap-2">
                  <span aria-hidden="true" className="text-accent-700">✓</span>
                  {point}
                </li>
              ),
            )}
          </ul>
          {wa ? (
            <p className="mt-5 text-[16.5px] text-ink-600">
              Prefer to chat?{" "}
              <a href={wa} target="_blank" rel="noopener noreferrer" className="font-medium text-accent-700 underline underline-offset-2">
                WhatsApp us
              </a>
            </p>
          ) : null}
        </div>
        <div className="rounded-(--radius-md) border border-line bg-white p-5 sm:p-6">
          <BulkQuoteForm source="bulk_quote_page" minSeats={50} defaultSeats={50} />
          <PriceDisclaimer className="mt-5" uae={regionForRender() === "AE"} />
        </div>
      </div>
    </div>
  );
}
