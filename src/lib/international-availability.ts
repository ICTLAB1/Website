import "server-only";
import { cardPaymentsAvailable } from "@/lib/payments/config";
import { getSiteConfig } from "@/lib/site-config";
import { INTERNATIONAL_CHECKOUT_ENABLED } from "@/lib/checkout";
import { overseasCurrencyFor } from "@/lib/international-checkout";

/** Whether the overseas card route can work right now: switched on, Stripe configured, a currency priced. */
export async function internationalCheckoutAvailable(): Promise<boolean> {
  if (!INTERNATIONAL_CHECKOUT_ENABLED) return false;
  const [stripe, config] = await Promise.all([cardPaymentsAvailable(), getSiteConfig()]);
  return stripe && overseasCurrencyFor(null, config.rates) !== null;
}
