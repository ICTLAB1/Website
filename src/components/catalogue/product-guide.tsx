import { regionForRender } from "@/lib/region-server";
import Link from "next/link";
import { PriceSourceNote } from "@/components/marketing/page-upgrades";

import { ButtonLink } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import type { ProductGuide } from "@/lib/content/guides";
import { effectivePriceMinor, formatMoney, gstAmountMinor } from "@/lib/money";
import { showInclusive, showPrice, statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { monthlyEquivalentMinor } from "@/lib/price-display";
import { resolvePriceTokens } from "@/lib/price-tokens";

/**
 * The buying guide on a product page: price by term, what is included, who it is
 * for, how it compares, how the licence works, what it runs on, why TechZoid.
 *
 * Every figure here comes from the product's own variants. The catalogue holds
 * annual prices; a term it has no variant for says "Get today's price" and offers
 * the quotation, and the structured data on the page leaves the Offer out for it.
 */

type Variant = {
  termMonths: number | null;
  licenceType?: string;
  name?: string;
  listPriceMinor: number;
  salePriceMinor: number | null;
  gstRatePercent: number;
};

const TERMS: Array<{ label: string; months: number }> = [
  { label: "Monthly", months: 1 },
  { label: "Annual (1 year)", months: 12 },
  { label: "3-year", months: 36 },
];

/** The price a term shows: its own variant, or for the annual row the only priced variant there is. */
function variantForTerm(variants: Variant[], months: number): Variant | null {
  const priced = variants.filter((variant) => effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) > 0);
  const exact = priced.find((variant) => variant.termMonths === months);
  if (exact) return exact;
  // One priced variant with no stated term is the annual subscription.
  if (months === 12 && priced.length === 1 && priced[0]!.termMonths == null) return priced[0]!;
  return null;
}

export function GuidePriceBlock({ variants, productName, display }: { variants: Variant[]; productName: string; display?: PriceDisplay }) {
  // A perpetual licence is paid once: it has no yearly price to show, and no "per month" line.
  const pricedVariants = variants.filter((variant) => effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) > 0);
  const oneTime = pricedVariants.length === 1 && pricedVariants[0]!.termMonths == null && (pricedVariants[0]!.licenceType === "PERPETUAL" || /perpetual|one-time/i.test(pricedVariants[0]!.name ?? "")) ? pricedVariants[0]! : null;
  const rows = oneTime ? [] : TERMS.flatMap((term) => {
    const variant = variantForTerm(variants, term.months);
    return variant ? [{ term, variant }] : [];
  });
  const annual = rows.find((row) => row.term.months === 12)?.variant;
  const inRupees = statesTaxSeparately(display);

  return (
    <section
      aria-labelledby="guide-price"
      className="mt-6 max-w-2xl rounded-(--radius-lg) border border-line bg-white p-5"
    >
      <h2 id="guide-price" className="text-[1.1rem] font-semibold text-graphite-900">
        {productName} price in India
      </h2>
      {oneTime ? (
        (() => {
          const exGst = effectivePriceMinor(oneTime.listPriceMinor, oneTime.salePriceMinor);
          const gst = gstAmountMinor(exGst, oneTime.gstRatePercent);
          return (
            <>
              <p className="mt-2 text-label font-semibold uppercase tracking-[0.1em] text-ink-500">Price</p>
              <p className="mt-1 text-[1.4rem] font-bold text-graphite-900">
                {inRupees ? formatMoney(exGst) : showPrice(exGst, oneTime.gstRatePercent, display)}{" "}
                <span className="text-meta font-medium text-ink-600">per device, one-time{inRupees ? ", excluding GST" : ""}</span>
              </p>
              {inRupees ? (
                <p className="mt-1 text-meta text-ink-600">
                  {formatMoney(exGst + gst)} including {oneTime.gstRatePercent}% GST.
                </p>
              ) : null}
            </>
          );
        })()
      ) : rows.length === 0 ? (
        <>
          <p className="mt-2 text-[17.5px] font-semibold text-graphite-900">Price on request</p>
          <p className="mt-1 text-meta text-ink-600">This product is quoted in writing, with a GST invoice on order.</p>
          <div className="mt-4">
            <ButtonLink href="/enquiry" variant="outline" size="sm">
              Ask for a price
            </ButtonLink>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-meta text-ink-600">{inRupees ? "Per user, with and without 18% GST. Only the terms we list are shown." : "Per user. Only the terms we list are shown."}</p>
          {/* A real table, so a crawler and a screen reader both get rows and columns. */}
          <TableWrap className="mt-4">
            <Table>
              <thead>
                <tr>
                  <Th>Term</Th>
                  {inRupees ? (
                    <>
                      <Th className="text-right">Excl. GST</Th>
                      <Th className="text-right">Incl. GST</Th>
                    </>
                  ) : (
                    <Th className="text-right">Price</Th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ term, variant }) => {
                  const exGst = effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor);
                  const gst = gstAmountMinor(exGst, variant.gstRatePercent);
                  return (
                    <Tr key={term.label}>
                      <Th scope="row" className="normal-case tracking-normal text-[16px] font-semibold text-graphite-900">
                        {term.label}
                      </Th>
                      {inRupees ? (
                        <>
                          <Td className="text-right text-[1.05rem] font-bold text-graphite-900">{formatMoney(exGst)}</Td>
                          <Td className="text-right">
                            {formatMoney(exGst + gst)} <span className="text-label text-ink-500">({variant.gstRatePercent}% GST)</span>
                          </Td>
                        </>
                      ) : (
                        <Td className="text-right text-[1.05rem] font-bold text-graphite-900">{showPrice(exGst, variant.gstRatePercent, display)}</Td>
                      )}
                    </Tr>
                  );
                })}
                {annual ? (
                  (() => {
                    // The yearly price spread over twelve months, labelled as exactly that: it is not a monthly term.
                    const exGst = effectivePriceMinor(annual.listPriceMinor, annual.salePriceMinor);
                    const month = monthlyEquivalentMinor(exGst);
                    const monthGst = monthlyEquivalentMinor(exGst + gstAmountMinor(exGst, annual.gstRatePercent));
                    return (
                      <Tr>
                        <Th scope="row" className="normal-case tracking-normal text-[16px] font-semibold text-graphite-900">
                          Per month (yearly price ÷ 12)
                        </Th>
                        {inRupees ? (
                          <>
                            <Td className="text-right">{formatMoney(month)}</Td>
                            <Td className="text-right">{formatMoney(monthGst)}</Td>
                          </>
                        ) : (
                          <Td className="text-right">{showInclusive(monthGst, display)}</Td>
                        )}
                      </Tr>
                    );
                  })()
                ) : null}
              </tbody>
            </Table>
          </TableWrap>
        </>
      )}
      <p className="mt-3 text-label leading-relaxed text-ink-500">
        Prices are indicative and confirmed on a written quotation, which takes account of your quantity and licensing
        programme.
      </p>
      {rows.length > 0 || oneTime ? <PriceSourceNote className="mt-2 text-label leading-relaxed text-ink-500" display={display} /> : null}
    </section>
  );
}

/** Resolves every price token in a guide, once, so the page and its FAQ markup say the same thing. */
export async function resolveProductGuide(guide: ProductGuide): Promise<ProductGuide> {
  const texts = [
    guide.intro,
    guide.whatIs ?? "",
    guide.included,
    guide.whoFor,
    guide.vs.intro,
    guide.vs.verdict,
    guide.licensing,
    guide.sysreq,
    ...guide.vs.rows.flatMap((row) => [row.thisProduct, row.alternative]),
    ...guide.faqs.map((faq) => faq.answer),
  ];
  const out = await resolvePriceTokens(texts);
  let i = 0;
  const next = () => out[i++]!;
  const resolved = {
    ...guide,
    intro: next(),
    whatIs: ((value) => (guide.whatIs === undefined ? undefined : value))(next()),
    included: next(),
    whoFor: next(),
    vs: { ...guide.vs, intro: next(), verdict: next(), rows: guide.vs.rows },
    licensing: next(),
    sysreq: next(),
  };
  const rows = guide.vs.rows.map((row) => ({ ...row, thisProduct: next(), alternative: next() }));
  const faqs = guide.faqs.map((faq) => ({ ...faq, answer: next() }));
  return { ...resolved, vs: { ...resolved.vs, rows }, faqs };
}

const H2 = "mt-12 text-[1.6rem] font-bold text-graphite-900";

export function ProductGuideIntro({ guide }: { guide: ProductGuide }) {
  return <Markdown body={guide.intro} className="prose-content mt-6 max-w-2xl text-[17.5px]" />;
}

/**
 * "What is <product>?" and "Key features", for the pages written to be found by the
 * plain product name. They sit above the price table: a visitor who searched the
 * bare name wants to know what the thing is before what it costs.
 */
export function ProductGuideWhatIs({ guide }: { guide: ProductGuide }) {
  if (!guide.whatIs) return null;
  return (
    <section aria-labelledby="what-is" className="mt-8 max-w-2xl">
      <h2 id="what-is" className="text-[1.4rem] font-bold text-graphite-900">
        What is {guide.displayName}?
      </h2>
      <Markdown body={guide.whatIs} className="prose-content mt-3 text-[17.5px]" />
      {guide.features && guide.features.length > 0 ? (
        <>
          <h2 id="key-features" className="mt-8 text-[1.4rem] font-bold text-graphite-900">
            Key features
          </h2>
          <ul className="prose-content mt-3 text-[17.5px]">
            {guide.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

export function ProductGuideSections({
  guide,
  productName,
  resellerLine,
  certifications,
  offices,
  categoryLink,
  related,
  brandLink,
}: {
  guide: ProductGuide;
  productName: string;
  /** "Autodesk reseller", or the confirmed designation where the brand record carries one. */
  resellerLine: string;
  certifications: string[];
  offices: string[];
  categoryLink: { href: string; label: string } | null;
  related: Array<{ slug: string; name: string }>;
  brandLink?: { href: string; label: string } | null;
}) {
  return (
    <div className="mt-4 max-w-3xl">
      <h2 className={H2}>What&apos;s included</h2>
      <Markdown body={guide.included} className="prose-content mt-4 text-[17.5px]" />

      <h2 className={H2}>Who {guide.displayName} is for</h2>
      <Markdown body={guide.whoFor} className="prose-content mt-4 text-[17.5px]" />

      {guide.vs.rows.length > 0 ? (
        <>
        <h2 className={H2}>
          {guide.displayName} vs {guide.vs.alternative}
        </h2>
        <Markdown body={guide.vs.intro} className="prose-content mt-4 text-[17.5px]" />
        <TableWrap className="mt-5">
          <Table>
            <thead>
              <tr>
                <Th>&nbsp;</Th>
                <Th>{guide.displayName}</Th>
                <Th>{guide.vs.alternative}</Th>
              </tr>
            </thead>
            <tbody>
              {guide.vs.rows.map((row) => (
                <Tr key={row.label}>
                  <Th scope="row" className="normal-case tracking-normal text-[15px] font-semibold text-graphite-900">{row.label}</Th>
                  <Td>{row.thisProduct}</Td>
                  <Td>{row.alternative}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
        <Markdown body={guide.vs.verdict} className="prose-content mt-5 text-[17.5px]" />
        </>
      ) : null}

      <h2 className={H2}>{guide.licensingHeading ?? "Single-user, multi-user and Flex"}</h2>
      <Markdown body={guide.licensing} className="prose-content mt-4 text-[17.5px]" />

      <h2 className={H2}>System requirements</h2>
      <Markdown body={guide.sysreq} className="prose-content mt-4 text-[17.5px]" />

      {guide.howToBuy ? (
        <>
          <h2 className={H2}>{guide.howToBuy.heading}</h2>
          <Markdown body={guide.howToBuy.body} className="prose-content mt-4 text-[17.5px]" />
        </>
      ) : null}

      <h2 className={H2}>Why buy {productName} from TechZoid</h2>
      <ul className="prose-content mt-4 text-[17.5px]">
        <li>{resellerLine}</li>
        {regionForRender() === "AE" ? null : (
          <li>
            GeM-registered seller (see our <Link href="/gem-software-supplier">GeM supplier page</Link>)
          </li>
        )}
        <li>{regionForRender() === "AE" ? "A UAE VAT invoice on every order" : "A GST invoice on every order, with the input credit claimable"}</li>
        {certifications.length > 0 ? <li>{certifications.join(", ")} certified</li> : null}
        <li>India-based support, including help with activation and with assigning and reassigning seats</li>
        {offices.length > 0 ? <li>Offices in {offices.join(" and ")}</li> : null}
        <li>Orders raised against your purchase order, on a written quotation</li>
      </ul>

      <h2 className={H2}>Keep reading</h2>
      <ul className="prose-content mt-4 text-[17.5px]">
        {brandLink ? (
          <li>
            <Link href={brandLink.href}>{brandLink.label}</Link>
          </li>
        ) : null}
        {regionForRender() === "AE" ? null : (
          <li>
            <Link href="/price-list">Price list</Link>
          </li>
        )}
        {categoryLink ? (
          <li>
            <Link href={categoryLink.href}>{categoryLink.label}: compare every product</Link>
          </li>
        ) : null}
        {related.map((item) => (
          <li key={item.slug}>
            <Link href={`/products/${item.slug}`}>{item.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
