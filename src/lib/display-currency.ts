import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { lookup } from "geoip-country";

import { clientIp } from "@/lib/auth/request";
import { isUae } from "@/lib/region-server";
import { getSiteConfig } from "@/lib/site-config";
import { currencyForVisitor } from "@/lib/visitor-currency";
import {
  CURRENCY_COOKIE,
  type CurrencyOption,
  type DisplayCurrency,
  type ExchangeRates,
} from "@/lib/currency";

/**
 * The currency this request is being read in, resolved once.
 *
 * Wrapped in React's `cache` because a catalogue page asks for it from the
 * header, the product grid and every card on it; without this that is one
 * cookie read and one settings read per price on the page.
 *
 * With no choice made yet, the country decides (see `lib/visitor-currency.ts`):
 * rupees in India, dirhams in the UAE, dollars elsewhere.
 *
 * Falls back to rupees for anything unset, unrecognised or unpriced, so a
 * cookie carrying "BTC" — or "USD" on a deployment that never set a dollar
 * rate — is simply ignored rather than producing a rupee figure under the
 * wrong symbol.
 */
export const getDisplayCurrency = cache(
  async (): Promise<{
    currency: DisplayCurrency;
    rates: ExchangeRates;
    options: CurrencyOption[];
  }> => {
    const config = await getSiteConfig();
    const rates = config.rates;
    // techzoid.ae reads every price in dirhams, whatever a cookie or the visitor's country says.
    const requested = (await isUae()) ? "AED" : (await cookies()).get(CURRENCY_COOKIE)?.value;
    const ip = await clientIp();
    const country = ip === "unknown" ? null : (lookup(ip)?.country ?? null);
    const userAgent = (await headers()).get("user-agent");

    return { ...currencyForVisitor({ country, userAgent, requested, rates }), rates };
  },
);
