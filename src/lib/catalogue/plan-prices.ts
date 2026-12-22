import { showInclusive, statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { buyHref } from "@/lib/checkout";
import "server-only";

import { isDirectlyPurchasable } from "@/lib/catalogue/audience";
import { DIRECT_PURCHASE_ENABLED, isQuoteOnly } from "@/lib/catalogue/quote-only";
import { prisma } from "@/lib/db";
import { effectivePriceMinor, formatMoney, gstAmountMinor } from "@/lib/money";
import { isAnnualPerUser } from "@/lib/price-display";
import { productListSelect } from "@/lib/queries/catalogue";

/**
 * A plan's price as the plan pages and the price list show it, read from the catalogue.
 *
 * The same rule the product pages and the plan cards use: the cheapest public variant, shown
 * only where the product is not quote-only. Nothing here is typed; a plan with no listed price
 * comes back `priced: false` and the page says "Get a quote".
 */
export type PlanRow = {
  slug: string;
  name: string;
  priced: boolean;
  exGstMinor: number;
  inclGstMinor: number;
  gstRate: number;
  /** "Annual commitment, billed yearly" or whatever the catalogue calls the variant. */
  termName: string | null;
  annualPerUser: boolean;
  /** Where "Buy now" is offered for it; otherwise the row asks for a quote. */
  buyHref: string | null;
  updatedAt: Date;
};

export async function loadPlanRows(slugs: readonly string[]): Promise<Map<string, PlanRow>> {
  const rows = await prisma.product.findMany({
    where: { slug: { in: [...slugs] }, status: "ACTIVE", deletedAt: null },
    select: { ...productListSelect, updatedAt: true },
  });
  const result = new Map<string, PlanRow>();
  for (const product of rows) {
    const quoteOnly = isQuoteOnly(product);
    const best = quoteOnly
      ? undefined
      : product.variants
          .map((variant) => ({ variant, price: effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) }))
          .filter((entry) => entry.price > 0)
          .sort((a, b) => a.price - b.price)[0];
    const gst = best ? gstAmountMinor(best.price, best.variant.gstRatePercent) : 0;
    result.set(product.slug, {
      slug: product.slug,
      name: product.name,
      priced: Boolean(best),
      exGstMinor: best?.price ?? 0,
      inclGstMinor: best ? best.price + gst : 0,
      gstRate: best?.variant.gstRatePercent ?? 18,
      termName: best?.variant.name ?? null,
      annualPerUser: best ? isAnnualPerUser(best.variant) : false,
      buyHref:
        best && DIRECT_PURCHASE_ENABLED && product.purchaseMode !== "ENQUIRY" && isDirectlyPurchasable(best.variant.audience)
          ? buyHref(best.variant.sku)
          : null,
      updatedAt: product.updatedAt,
    });
  }
  return result;
}

/** "₹10,320 /user/year + 18% GST (₹12,178 incl. GST)", or "Get a quote" where nothing is listed. */
export function planPriceText(row: PlanRow | undefined, display?: PriceDisplay): string {
  if (!row || !row.priced) return "Get a quote";
  const unit = row.annualPerUser ? "/user/year" : "per licence";
  // Outside rupees: one all-in converted figure, no tax wording (see lib/currency.ts).
  if (!statesTaxSeparately(display)) return `${showInclusive(row.inclGstMinor, display)} ${unit}`;
  return `${formatMoney(row.exGstMinor)} ${unit} + ${row.gstRate}% GST (${formatMoney(row.inclGstMinor)} incl. GST)`;
}

/** The latest change to any of these plans' product records, for "Last updated". */
export function lastChange(rows: Iterable<PlanRow>): Date | null {
  let latest: Date | null = null;
  for (const row of rows) if (!latest || row.updatedAt > latest) latest = row.updatedAt;
  return latest;
}
