import { regionForRender } from "@/lib/region-server";
import { uaeLinkable } from "@/lib/region";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import type { BrandGuide } from "@/lib/content/guides";

/**
 * The written part of a brand hub: what the brand is known for, the product lines
 * TechZoid quotes, how to choose, how it is bought in India, and why buy it here.
 *
 * It states no price and no partner status. Where the catalogue has no listing for
 * the brand it says so and offers the quotation; "authorised" never appears here,
 * because that wording is gated per publisher elsewhere.
 */

const H2 = "mt-12 text-[1.6rem] font-bold text-graphite-900";

export function BrandGuideSections({
  guide,
  certifications,
  offices,
  hasCatalogue,
  brandSlug,
}: {
  guide: BrandGuide;
  certifications: string[];
  offices: string[];
  hasCatalogue: boolean;
  brandSlug: string;
}) {
  const onUae = regionForRender() === "AE";
  const keepReading = onUae ? guide.related.filter((link) => uaeLinkable(link.href)) : guide.related;
  return (
    <div className="max-w-3xl pb-4">
      <h2 className="mt-12 text-[1.6rem] font-bold text-graphite-900">{onUae ? `About ${guide.displayName} for UAE businesses` : `About ${guide.displayName} for Indian businesses`}</h2>
      <Markdown body={guide.intro} className="prose-content mt-4 text-[17.5px]" />

      <h2 className={H2}>{guide.displayName} product lines we quote</h2>
      <ul className="mt-4 divide-y divide-line rounded-(--radius-lg) border border-line bg-white">
        {guide.lines.map((line) => (
          <li key={line.name} className="p-4">
            <p className="text-[16.5px] font-semibold text-graphite-900">{line.name}</p>
            <p className="mt-1 text-[16px] leading-relaxed text-ink-600">{line.use}</p>
          </li>
        ))}
      </ul>

      {hasCatalogue ? null : (
        <div className="mt-6 rounded-(--radius-lg) border border-line bg-surface-muted p-5">
          <h3 className="text-[1.05rem] font-semibold text-graphite-900">Get today&apos;s price</h3>
          <p className="mt-1 text-[16px] leading-relaxed text-ink-600">
            {guide.displayName} is quoted on request rather than listed with a price. Send us the product, quantity and
            term and we return a written quotation{regionForRender() === "AE" ? "." : " with a GST invoice."}
          </p>
          <ButtonLink href={`/enquiry?brand=${brandSlug}`} rel="nofollow" className="mt-4">
            Get a quote for {guide.displayName}
          </ButtonLink>
        </div>
      )}

      <h2 className={H2}>How to choose {guide.displayName} products</h2>
      <Markdown body={guide.choose} className="prose-content mt-4 text-[17.5px]" />

      {regionForRender() === "AE" ? null : (
        <>
          <h2 className={H2}>How {guide.displayName} is bought in India</h2>
          <Markdown body={guide.buying} className="prose-content mt-4 text-[17.5px]" />
        </>
      )}

      <h2 className={H2}>Why buy {guide.displayName} from TechZoid</h2>
      <ul className="prose-content mt-4 text-[17.5px]">
        <li>{guide.displayName} reseller: we quote and supply it alongside the rest of your software{onUae ? "" : " and hardware"}</li>
        <li>{regionForRender() === "AE" ? "A UAE VAT invoice on every order" : "A GST invoice on every order, with the input credit usually claimable by GST-registered buyers"}</li>
        {certifications.length > 0 ? <li>{certifications.join(", ")} certified</li> : null}
        <li>Deployment and activation support through our managed IT services</li>
        {offices.length > 0 ? <li>Offices in {offices.join(" and ")}</li> : null}
        <li>One written quotation and one purchase order across brands</li>
      </ul>

      {keepReading.length > 0 ? (
        <>
          <h2 className={H2}>Keep reading</h2>
          <ul className="prose-content mt-4 text-[17.5px]">
            {keepReading.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
