import { QuoteJumpLink } from "@/components/pricing/quote-jump-link";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { getDisplayCurrency } from "@/lib/display-currency";
import { effectivePriceMinor, formatMoney, formatTerm, gstAmountMinor } from "@/lib/money";
import { showPrice, statesTaxSeparately } from "@/lib/price-display";

type Plan = {
  name: string;
  termMonths: number | null;
  listPriceMinor: number;
  salePriceMinor: number | null;
  gstRatePercent: number;
};

/**
 * The "Plans & pricing" tab: every priced option in one table, with the quote
 * button beside it. Same figures as the price column and the price table lower
 * on the page (`effectivePriceMinor`, GST added by `gstAmountMinor`), shown in
 * the one place a buyer who has opened the tabs expects them. Options with no
 * price are left out rather than shown as zero.
 */
export async function PlansTab({ productName, plans }: { productName: string; plans: Plan[] }) {
  const rows = plans.filter((plan) => effectivePriceMinor(plan.listPriceMinor, plan.salePriceMinor) > 0);
  if (rows.length === 0) {
    return (
      <div className="max-w-3xl text-[16.5px] text-ink-700">
        <p>{productName} is quoted to your requirement.</p>
        <div className="mt-4">
          <QuoteJumpLink product={productName}>Get a quote</QuoteJumpLink>
        </div>
      </div>
    );
  }
  const display = await getDisplayCurrency();
  const inRupees = statesTaxSeparately(display);
  return (
    <div className="max-w-3xl">
      <TableWrap>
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
            {rows.map((plan) => {
              const exGst = effectivePriceMinor(plan.listPriceMinor, plan.salePriceMinor);
              return (
                <Tr key={`${plan.name}-${plan.termMonths}`}>
                  <Td>{plan.name}</Td>
                  <Td>{formatTerm(plan.termMonths)}</Td>
                  {inRupees ? (
                    <>
                      <Td className="text-right font-semibold text-graphite-900">{formatMoney(exGst)}</Td>
                      <Td className="text-right">{formatMoney(exGst + gstAmountMinor(exGst, plan.gstRatePercent))}</Td>
                    </>
                  ) : (
                    <Td className="text-right font-semibold text-graphite-900">{showPrice(exGst, plan.gstRatePercent, display)}</Td>
                  )}
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </TableWrap>
      <p className="mt-3 text-meta text-ink-600">Prices are indicative and exclude delivery. Ordering for a team? Ask for a written quote.</p>
      <div className="mt-4">
        <QuoteJumpLink product={productName}>Get a quote for {productName}</QuoteJumpLink>
      </div>
    </div>
  );
}
