# Microsoft price file, December 2026

Source: the Microsoft price file supplied by the owner (408 rows, 184 Microsoft product ids).

- **Price shown:** the file's "Unit Sell Price", exactly as it stands, excluding GST, no margin. "Discounted Price" is not used.
  This is the price the owner pays Microsoft, and it is below the retail price the site shows for existing products
  (for example Microsoft 365 Business Standard: file 8,256, site 10,320). The owner chose this knowingly.
- **Which rows:** only products the site does not already list. A product that matches an existing SKU, address or Microsoft
  product name is left exactly as it is, price included. To move existing prices to the file's figures, that is a separate change.
- **Not listed:** rows with no price (free items and trials), 11 rows.
- **Listed "On quote":** rows above the largest amount the catalogue stores (the Dynamics 365 e-Commerce Tier 3 bands and one Commerce Scale Unit).
- **Search:** the new pages are short template pages, so they ask search engines not to index them (`noindex, follow`) and are left out of the sitemap, like the other thin pages. See `src/lib/content/unit-sell-held-back.ts`.
- **Rebuild:** `npx tsx scripts/build-unit-sell-products.ts <file.xlsx>` regenerates `prisma/content-migrations/microsoft-unit-sell-list.generated.ts`.
