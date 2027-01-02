# Microsoft prices: January 2027 channel price list

Source: `CHANNEL_PRICE_LIST_JAN_27.xlsx`, sheet NCE (3,898 rows), supplied by the owner.
Applied by the content migration `prisma/content-migrations/2027-01-microsoft-jan27-prices.ts`.

- **Price shown:** the list's "Unit SELL Price", as it stands, excluding GST, no margin. This follows the owner's December 2026
  decision (`docs/pricing/2026-12-unit-sell-list.md`). "Discounted Price" and "ERP Price" are not used.
- **Old prices removed:** each matched option's list price is replaced and any stored sale price is cleared.
- **Only products already on the site.** Options are matched by SKU, or by product name to that product's one commercial, up-front,
  12-month option. No products are added (the list holds about 3,000 more options than the site carries).
- **Not used:** the PERPETUAL, SUBSCRIPTION and EST sheets (the December change also read only the NCE sheet).
- **Rebuild:** `npx tsx scripts/build-microsoft-jan27-prices.ts <file.xlsx>`.
- **Check on a copy of the catalogue:** 379 options moved (for example Business Standard 8,256 to 9,552; Business Basic 1,632 to 1,872;
  Business Premium 17,568 to 20,304); a second run changes nothing.

## techzoid.ae (AED) prices

Applied by `prisma/content-migrations/2027-01-microsoft-uae-aed-prices.ts`. The owner's rule: the list's Unit SELL Price + 18% GST + 15%,
divided by 25 to give dirhams, rounded to a whole dirham, stored before UAE VAT (the price's own 5% VAT setting is unchanged):
`AED = round(price x 1.18 x 1.15 / 25)`. Same matching as the rupee change; old AED prices on matched options are replaced and the
sale price cleared, with each change written to the UAE price history. Example: Business Standard Rs 9,552 becomes AED 518.
