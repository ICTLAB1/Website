import { regionForRender } from "@/lib/region-server";
import Image from "next/image";

import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { currentCertifications } from "@/lib/queries/certifications";
import { googleRatingLabel, GOOGLE_RATING } from "@/lib/trust";
import { whatsappHref } from "@/lib/product-context";
import { getSiteConfig } from "@/lib/site-config";

/**
 * What to know before asking, directly under a price.
 *
 * A GST invoice, the partner programmes this business may currently name (only
 * those with issued badge artwork — see `currentPartnerBadges`; a brand without
 * a badge file shows nothing rather than a claim without evidence), the
 * certifications it holds and the public review figure from one config value.
 * Every item is a statement already made elsewhere on the site.
 *
 * Also carries the desktop WhatsApp button, beside the price where the question
 * "can I just ask?" occurs. On a phone the sticky bar does that job, so the
 * button is hidden below `md`.
 */
export async function PriceTrustStrip({ productName, path }: { productName: string; path: string }) {
  const [badges, certifications, config] = await Promise.all([
    currentPartnerBadges(),
    currentCertifications(),
    getSiteConfig(),
  ]);
  const wa = whatsappHref(config.phone.sales, productName, path);

  return (
    <div className="mt-4 space-y-3 rounded-(--radius-md) border border-line bg-white p-4 text-meta text-ink-700">
      {wa ? (
        <a
          href={wa}
          data-product={productName}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden h-11 items-center justify-center gap-2 rounded-(--radius-md) border border-accent-700 text-[16.5px] font-semibold text-accent-700 hover:bg-accent-50 md:flex"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 2a8 8 0 0 0-6.9 12l-1 3.6 3.7-1A8 8 0 1 0 10 2zm4.2 11.2c-.2.5-1 1-1.5 1-.4.1-.9.1-1.5-.1a9 9 0 0 1-4.2-3.6c-.3-.5-1-1.5-1-2.5s.5-1.4.7-1.7c.2-.2.4-.2.6-.2h.4c.1 0 .3 0 .4.3l.7 1.5c.1.1 0 .3 0 .4l-.3.4-.2.2c-.1.1-.2.3-.1.5.5.8 1.2 1.5 2 1.9.2.1.4.1.5 0l.6-.7c.1-.2.3-.2.5-.1l1.5.7c.2.1.3.2.3.3.1.2.1.6-.1 1z" />
          </svg>
          Ask on WhatsApp
        </a>
      ) : null}
      <ul className="space-y-1.5" aria-label="Why buy from us">
        <li className="flex gap-2">
          <span aria-hidden="true" className="text-accent-700">✓</span>
          {regionForRender() === "AE" ? "Quotations in AED, excluding 5% UAE VAT" : "GST invoice with every order"}
        </li>
        <li className="flex gap-2">
          <span aria-hidden="true" className="text-accent-700">★</span>
          <a href={GOOGLE_RATING.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {googleRatingLabel()}
          </a>
        </li>
      </ul>
      {badges.length > 0 ? (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Authorised partner">
          {badges.map((badge) => (
            <li key={badge.slug} className="flex items-center gap-2">
              <Image src={badge.badge} alt={`${badge.name} ${badge.label}`} width={96} height={32} className="h-8 w-auto" />
            </li>
          ))}
        </ul>
      ) : null}
      {certifications.length > 0 ? (
        <p className="text-ink-600">
          <span className="font-semibold text-graphite-900">Certified: </span>
          {certifications.map((c) => c.standard).join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
