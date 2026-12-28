# Product and price audit

- The UAE site shows the same AED prices as the Indian site's AED view; where there is no AED rate, a product is quote-only. No price is invented and no rate is made up.
- CI job "Check written prices against the catalogue" runs after each deploy and passed after #250 and #252.
- UAE structured data carries no Offer price and the merchant feed is off for the UAE site.
- The quotation tax line: VAT is described as a separate line where it applies. **The VAT registration treatment per product has not been verified**; the TRN printed in the footer comes from the site settings and was not changed.
- Open: confirm VAT treatment per supply type and whether prices shown are VAT-exclusive (the site says indicative and excludes VAT treatment claims).
