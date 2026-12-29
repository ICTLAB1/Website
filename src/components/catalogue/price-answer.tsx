import { PriceSourceNote } from "@/components/marketing/page-upgrades";
import { headlineVariant } from "@/lib/catalogue/headline-price";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { effectivePriceMinor, formatMoney, formatTerm, gstAmountMinor } from "@/lib/money";
import { getDisplayCurrency } from "@/lib/display-currency";
import { isAnnualPerUser, monthlyEquivalentMinor, showInclusive, showPrice, statesTaxSeparately } from "@/lib/price-display";

type Variant = {
  name: string;
  termMonths: number | null;
  seats: number;
  listPriceMinor: number;
  salePriceMinor: number | null;
  gstRatePercent: number;
};

const priced = (variants: Variant[]) =>
  variants.filter((variant) => effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) > 0);

/**
 * "How much does <product> cost in India?", answered in two or three sentences straight
 * after the heading, for the people (and the AI assistants) that quote the first clear
 * answer on a page. Every figure is computed from the product's own priced variants, in
 * rupees excluding GST with the GST-inclusive figure beside it, so it cannot disagree with
 * the price table below it or with the page's structured data.
 *
 * Nothing is rendered for a product with no price: a page that says "price on request" has
 * no price to answer with.
 */
export async function ProductPriceAnswer({ name, shortDescription, variants, year }: { name: string; shortDescription: string; variants: Variant[]; year: number }) {
  const rows = priced(variants);
  if (rows.length === 0) return null;
  const first = headlineVariant(rows)!;
  const exGst = effectivePriceMinor(first.listPriceMinor, first.salePriceMinor);
  const incl = exGst + gstAmountMinor(exGst, first.gstRatePercent);
  const perUserYear = isAnnualPerUser(first);
  const display = await getDisplayCurrency();

  // Outside rupees the figure is the whole amount, with no tax wording beside it (see lib/currency.ts).
  const price = !statesTaxSeparately(display)
    ? perUserYear
      ? `${name} costs ${showPrice(exGst, first.gstRatePercent, display)} per user per year (about ${showInclusive(monthlyEquivalentMinor(incl), display)} a month).`
      : `${name} starts at ${showPrice(exGst, first.gstRatePercent, display)}${first.termMonths ? ` for ${formatTerm(first.termMonths).toLowerCase()}` : ""}.`
    : perUserYear
    ? `${name} costs ${formatMoney(exGst)} per user per year excluding GST (about ${formatMoney(monthlyEquivalentMinor(exGst))} a month), or ${formatMoney(incl)} including ${first.gstRatePercent}% GST.`
    : `${name} starts at ${formatMoney(exGst)}${first.termMonths ? ` for ${formatTerm(first.termMonths).toLowerCase()}` : ""} excluding GST, or ${formatMoney(incl)} including ${first.gstRatePercent}% GST.`;
  const included = shortDescription.trim().replace(/\.?$/, ".");

  return (
    <section aria-labelledby="price-answer" className="mt-6 max-w-2xl rounded-(--radius-lg) border border-line bg-surface-muted p-5">
      <h2 id="price-answer" className="text-[1.1rem] font-semibold text-graphite-900">
        How much does {name} cost in India in {year}?
      </h2>
      <p className="mt-2 text-[17.5px] leading-relaxed text-graphite-900">
        {price} {included} The price is indicative and is confirmed on a written quotation.
      </p>
    </section>
  );
}

/** A real HTML table of every priced option: what it is, the term, the price before and after GST. */
export async function VariantPriceTable({ name, variants }: { name: string; variants: Variant[] }) {
  const rows = priced(variants);
  if (rows.length === 0) return null;
  const display = await getDisplayCurrency();
  const inRupees = statesTaxSeparately(display);
  return (
    <section aria-labelledby="price-table" className="mt-6 max-w-2xl">
      <h2 id="price-table" className="text-[1.1rem] font-semibold text-graphite-900">
        {name} price by option
      </h2>
      <TableWrap className="mt-3">
        <Table>
          <thead>
            <tr>
              <Th>Option</Th>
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
            {rows.map((variant) => {
              const exGst = effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor);
              const incl = exGst + gstAmountMinor(exGst, variant.gstRatePercent);
              return (
                <Tr key={`${variant.name}-${variant.termMonths}`}>
                  <Td>{variant.name}</Td>
                  <Td>{formatTerm(variant.termMonths)}</Td>
                  {inRupees ? (
                    <>
                      <Td className="text-right font-semibold text-graphite-900">{formatMoney(exGst)}</Td>
                      <Td className="text-right">{formatMoney(incl)}</Td>
                    </>
                  ) : (
                    <Td className="text-right font-semibold text-graphite-900">{showPrice(exGst, variant.gstRatePercent, display)}</Td>
                  )}
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </TableWrap>
      <PriceSourceNote display={display} />
    </section>
  );
}

/**
 * "Last updated: December 2026", from the date the product record last changed. A page that was read through on a stated
 * day (`reviewed`) says "Last reviewed: 29 December 2026" instead.
 */
export function LastUpdated({ date, className, reviewed = false }: { date: Date; className?: string; reviewed?: boolean }) {
  const shown = reviewed
    ? date.toLocaleString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })
    : date.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  return (
    <p className={className ?? "mt-3 text-meta text-ink-500"}>
      {reviewed ? "Last reviewed" : "Last updated"}: <time dateTime={date.toISOString()}>{shown}</time>
    </p>
  );
}
