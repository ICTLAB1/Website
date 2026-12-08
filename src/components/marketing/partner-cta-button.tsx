"use client";

import { ButtonLink } from "@/components/ui/button";
import { GLOBAL_CUSTOMER_TYPE_EVENT, RESELLER_TYPE } from "@/lib/global-lead";

/**
 * "Become a partner": scrolls to the quote form and sets "I am" to reseller / IT partner.
 *
 * An ordinary link to `#quote` first, so it works without JavaScript and is counted as the
 * quote-button click it is; the click then tells the form which customer type to pre-select.
 */
export function PartnerCtaButton({ children }: { children: React.ReactNode }) {
  return (
    <ButtonLink
      href="#quote"
      size="lg"
      onClick={() => window.dispatchEvent(new CustomEvent(GLOBAL_CUSTOMER_TYPE_EVENT, { detail: RESELLER_TYPE }))}
    >
      {children}
    </ButtonLink>
  );
}
