/**
 * Whether a visitor can pay for a product on this site.
 *
 * There is no online payment yet, so this is `false`, and every "Buy now" the site used to show is
 * "Get price & buy" and opens the quote request with the product, SKU and quantity already filled in.
 * A button that promised a purchase and then led nowhere was sending people away from the page.
 *
 * To switch real checkout back on, change this one value to `true`. Nothing else needs touching:
 * the label, the destination and the `/buy` page all follow it. The payment gateways themselves are
 * configured separately in the admin payment settings.
 */
export const ONLINE_CHECKOUT_ENABLED = false;

/** The words on every purchase button. The only place the label "Buy now" exists. */
export const BUY_BUTTON_LABEL = ONLINE_CHECKOUT_ENABLED ? "Buy now" : "Get price & buy";

/** Where a purchase button goes: real checkout when it exists, otherwise the quote request. */
export function buyHref(sku: string, quantity?: number, checkoutEnabled: boolean = ONLINE_CHECKOUT_ENABLED): string {
  const params = new URLSearchParams({ sku });
  if (checkoutEnabled) return `/buy?${params.toString()}`;
  if (quantity && Number.isFinite(quantity) && quantity > 1) params.set("qty", String(Math.floor(quantity)));
  return `/enquiry?${params.toString()}`;
}

/**
 * Where a visitor who lands on a `/buy` address goes while checkout is off.
 * Whatever they had chosen (the SKU and the quantity) travels with them.
 */
export function quoteHrefForBuyParams(params: { sku?: string | string[]; qty?: string | string[]; quantity?: string | string[] }): string {
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)?.trim();
  const sku = first(params.sku);
  if (!sku) return "/enquiry";
  const rawQty = Number.parseInt(first(params.qty) ?? first(params.quantity) ?? "", 10);
  return buyHref(sku, Number.isFinite(rawQty) ? rawQty : undefined, false);
}

/**
 * Card checkout for buyers outside India (`/buy/international`).
 *
 * Separate from `ONLINE_CHECKOUT_ENABLED`, which stays off: Indian buyers still go to the quote request.
 * This route is offered only when Stripe is switched on and configured in the admin payment settings and
 * a USD or AED exchange rate is set (see `internationalCheckoutAvailable`), so turning this on without
 * those changes nothing a visitor can see.
 */
export const INTERNATIONAL_CHECKOUT_ENABLED = true;
