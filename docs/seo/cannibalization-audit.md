# Cannibalization audit (10 December 2026)

**What this is.** A check of the live site (591 pages in the sitemap) done *before* any change, looking for pages that compete with each other in Google. Everything below describes the site as it was before this work.

## 1. Pages that share a title or a main heading (H1)

| Shared title | Pages |
|---|---|
| Microsoft 365 Business Standard Price in India \| TechZoid | `/microsoft-365/business-standard` and `/products/microsoft-365-business-standard` |

- This is the only pair of indexable pages with the same title. **No two pages share the same H1.**
- `/microsoft-365/business-premium` is the same kind of twin, but its title already differs slightly from the product page's, so Google saw two near-identical pages instead of two identical ones.

## 2. Pages whose canonical points to a different page

| Page | Its canonical points to |
|---|---|
| `/microsoft-365/business-standard` | `/products/microsoft-365-business-standard` |
| `/microsoft-365/business-premium` | `/products/microsoft-365-business-premium` |

These are the only two. Both are plain copies of the product page (same plan, same search), so they are redirected (section 5 of the plan below). They are still listed in the sitemap and are linked from about 10 pages (the Microsoft 365 hub, a blog guide, the data-loss-prevention page, "related guides" lists and the menus' source content).

## 3. Price mismatches on product pages

Checked on all 371 product pages: the price box, the search description, the Quick answer, and the price inside the Google data (Product schema).

- **Search description, Quick answer and Google data agree with each other on every product page.** All use the price in the product data (for Business Standard: ₹9,200 + 18% GST = ₹10,856).
- **The only contradiction is the price box itself**, on 5 products that carry a second "list price" in the data. The box strikes through the list price and shows a "Save N%" badge, so the page appears to show two prices:

| Product | What the box showed as the struck-through price | Badge |
|---|---|---|
| `/products/microsoft-365-business-standard` | ₹10,690 (real price ₹9,200 + GST) | Save 13% |
| `/products/microsoft-365-business-premium` | ₹21,690 (real price ₹18,690 + GST) | Save 13% |
| `/products/autocad-lt` | ₹37,500 | Save 17% |
| `/products/microsoft-office-home-and-business-2024` | ₹22,999 | Save 6% |
| `/products/windows-11-pro-upgrade` | ₹15,887 | Save 10% |

The same "% off" badge and struck-through figure also appear on the product cards and tiles for these products, so the contradiction repeats in lists. I could not confirm any of these list prices is a price Microsoft or Autodesk publishes, so the fix is to show only the one price in the product data.

## 4. Pages competing for the same search

The six groups from Search Console, with what each page currently says:

| Search | Page | Title today |
|---|---|---|
| microsoft 365 / office 365 price in india | `/blog/what-is-microsoft-365-plans-apps-price-india` (owner) | What Is Microsoft 365? Plans, Apps & Price in India |
| | `/microsoft-365-business-plans-and-pricing` | Microsoft 365 Plans & Prices in India (2026) \| TechZoid |
| | `/microsoft-365-price-list` | Microsoft 365 Price List India (2026) – All Plans \| TechZoid |
| | `/microsoft-365` | Microsoft 365 India – Plans for Business & Home \| TechZoid |
| business standard price in india | `/products/microsoft-365-business-standard` (owner) | Microsoft 365 Business Standard Price in India \| TechZoid |
| | `/microsoft-365/business-standard` | same title (copy) |
| | `/blog/microsoft-365-business-standard-price-in-india` | Microsoft 365 Business Standard: three ways to buy it |
| business basic price in india | `/products/microsoft-365-business-basic` (owner) | Microsoft 365 Business Basic Price in India \| TechZoid |
| | `/blog/microsoft-365-business-basic-price-in-india` | Microsoft 365 Business Basic: is it the right plan? |
| business premium price in india | `/products/microsoft-365-business-premium` (owner) | Microsoft 365 Premium – Price & Licence in India \| TechZoid (H1 "Microsoft 365 Business Premium Plan") |
| | `/microsoft-365/business-premium` | Microsoft 365 Business Premium Price in India \| TechZoid (copy) |
| | `/blog/microsoft-365-business-premium-price-in-india` | Microsoft 365 Business Premium: how to pay across the year |
| autocad price in india | `/blog/autocad-subscription-price-in-india` (owner) | AutoCAD subscription explained \| TechZoid — **has no "Price in India" title** |
| | `/products/autocad` | AutoCAD Price in India 2026 – Buy Genuine Licence \| TechZoid — **competes with the owner** |
| | `/autocad` | Buy AutoCAD Licence \| AutoCAD Reseller in India \| TechZoid |
| adobe creative cloud price in india | `/blog/adobe-creative-cloud-price-in-india` (owner) | What Adobe Creative Cloud costs a business in India, and what changes the figure — **no "Price in India" title** |
| | `/products/adobe-creative-cloud-all-apps-teams` | Adobe Creative Cloud Price India – Subscription \| TechZoid — **competes with the owner** |
| | `/adobe-plans-and-pricing` | Adobe Creative Cloud and Acrobat Plans and Pricing in India |
| | `/adobe-creative-cloud` | Adobe Creative Cloud – Design Software for Teams \| TechZoid |

Two things stand out: for AutoCAD and Creative Cloud the page chosen as owner does not currently carry the "Price in India" title, while the product pages do. And the Business Premium product page is the owner for its search but its title and H1 do not say "Price in India".

## 5. Other checks done on the way (no action needed unless listed)

- All 591 sitemap pages return 200; no page is set to "noindex"; every page has a title, a description, a canonical, exactly one H1 and valid Google data; no images without alt text.
- 1,191 distinct internal links were followed: none broken. 15 links of the form `/products?brand=<name>` work but go through a 301 to `/brands/<name>`; they could point straight at `/brands/<name>`.
- One title is 64 characters (`/global`), and one description is 165 characters (`/microsoft-365-partner-india`); both are slightly long and may be cut in search results.

## 6. What was changed (Prompt 22)

**Redirects (301):** `/microsoft-365/business-standard` → `/products/microsoft-365-business-standard`; `/microsoft-365/business-premium` → `/products/microsoft-365-business-premium`. Both are removed from the sitemap and from internal links. (`/microsoft-365/business-basic` already returned 404.)

**Titles and headings (old → new):**

| Page | Old title | New title |
|---|---|---|
| `/microsoft-365-business-plans-and-pricing` | Microsoft 365 Plans & Prices in India (2026) | Compare Microsoft 365 Business Plans |
| `/microsoft-365-price-list` | Microsoft 365 Price List India (2026) – All Plans | Microsoft 365 Price List – Every Plan We Sell |
| `/microsoft-365` | Microsoft 365 India – Plans for Business & Home | Microsoft 365 Licensing from a CSP Partner |
| `/products/microsoft-365-business-premium` | Microsoft 365 Premium – Price & Licence in India | Microsoft 365 Business Premium Price in India |
| `/blog/microsoft-365-business-standard-price-in-india` | Microsoft 365 Business Standard: three ways to buy it | Is Microsoft 365 Business Standard worth it? Features explained |
| `/blog/microsoft-365-business-basic-price-in-india` | Microsoft 365 Business Basic: is it the right plan? | Microsoft 365 Business Basic: what you get and limits |
| `/blog/microsoft-365-business-premium-price-in-india` | Microsoft 365 Business Premium: how to pay across the year | Microsoft 365 Business Premium security features explained |
| `/blog/autocad-subscription-price-in-india` | AutoCAD subscription explained | AutoCAD Price in India: Subscription Plans Explained |
| `/products/autocad` | AutoCAD Price in India 2026 – Buy Genuine Licence | AutoCAD 2026 Subscription – Get a Quote |
| `/autocad` | Buy AutoCAD Licence \| AutoCAD Reseller in India | Buy AutoCAD Licence — Autodesk Reseller |
| `/blog/adobe-creative-cloud-price-in-india` | What Adobe Creative Cloud costs a business in India… | Adobe Creative Cloud Price in India: What a Business Pays |
| `/adobe-plans-and-pricing` | Adobe Creative Cloud and Acrobat Plans and Pricing in India | Compare Adobe Plans for Business |
| `/products/adobe-creative-cloud-all-apps-teams` | Adobe Creative Cloud Price India – Subscription | Creative Cloud All Apps for Teams – Buy Licence |
| `/adobe-creative-cloud` | unchanged title (already a brand hub) | — (opening link to the owner added) |

Every page that is not the owner now opens with a sentence linking to its owner, using the exact search phrase as the link text.

**Prices:** the strikethrough "was" price and "Save N%" badge are hidden on the five products where they appeared, because the list prices could not be confirmed as published prices. Meta description, Quick answer, Product data and the visible price already agreed everywhere.

**Guard:** `tests/unique-titles.test.ts` fails the build if two titles written in the repository match; `scripts/check-duplicate-titles.mjs <site>` checks the whole live sitemap (duplicate titles, redirected sitemap URLs, canonicals pointing elsewhere).
