# TechZoid transformation, Stage 1: audit (5 Dec 2026)

Read-only audit. Nothing on the live site was changed by this document. Figures come from
the repository, the production database copy used for local builds, and the live
`sitemap.xml` / `robots.txt`. Anything I could not verify is marked **unverified**.

## 1. The headline

Most of this brief has already been built, in stages, over the last weeks, on the existing
codebase. The site is not a candidate for a rebuild, and I will not do one. What remains is a
set of specific gaps, listed in section 6. Two preconditions in the brief are not met today:
**there is no staging environment**, and **Search Console / GA4 history has not been exported
into the repository**.

## 2. Technology (item-by-item from the brief)

| Item | Finding |
|---|---|
| Frontend | Next.js ^16.4.6 App Router, React ^19.2.8, TypeScript 5.9 strict, Tailwind 4.3 |
| Backend | Same Next.js app: server components, server actions, 32 `route.ts` API routes |
| Database | PostgreSQL via Prisma ^6.19, 85 models (enquiry, quote, order, payment, licence, renewal spine; catalogue; CMS) |
| CMS | Database-backed pages and blocks edited in `/admin`; SEO guides as JSON in `content/seo/` compiled to generated TypeScript |
| Routing | 148 page routes; catch-all `[...slug]` serves CMS pages; legacy redirects in `next.config.ts` with tests |
| Integrations | CRM (crm.ttpldelhi.com) two-way, Azure email, payment gateways, Meta CAPI, GA4 via consent-gated tag |
| Hosting | One Azure VM, Docker, Caddy (www→bare 301, http→https). Deploy is a manual GitHub Actions run on `main` |
| CI | Types, lint, tests, build; dependency advisories; container boot test. 1,498 unit tests and 57 verification scripts |
| Animation libraries | None. CSS plus two small components (`reveal`, `count-up`). Reduced-motion is handled |
| Backups | `deploy/backup.sh` nightly DB dump, 14 kept. Restore test: **unverified** |

## 3. Inventory

| Item | Count |
|---|---|
| URLs in live sitemap | **561** (full list: `docs/audit/url-inventory-2026-12-05.csv`) |
| Product pages | 367 (366 active products: 325 software, 41 hardware) |
| Variants / SKUs | 543 |
| Brands | 64 rows, **13 with products**; 18 brand URLs in sitemap |
| Blog posts | 44 URLs (41 published posts in the database) |
| Industry / service / solution pages | 17 / 15 / 10 |
| UAE pages | 6 |
| Written SEO guides | 30 product guides, 15 category guides, 10 brand hubs |
| Products with a fixed price | **90 of 366**; the rest are quote-only |
| Products with **no product image** | **284 of 366 (78%)**; they show a brand logo |

## 4. SEO state

- Redirects, canonicals, hreflang (en-IN / en-AE), sitemap (dynamic), robots.txt (dynamic, facet
  URLs disallowed) are all in place and tested. The www→bare redirect is single-hop.
- Product structured data was removed deliberately: Search Console flagged Product schema with no
  price. It is emitted only where a real price exists. FAQ, Breadcrumb, Organization, LocalBusiness,
  WebSite are live. No ratings are invented.
- `robots.txt` disallows `/api/`, which includes the new `/api/merchant-feed.xml`. Merchant Center
  fetching may be unaffected, but this is **unverified**; moving the feed to a non-`/api/` path is a
  small safe change.
- Last baseline held in the repo (`docs/seo-competitor-and-keyword-gap.md`, 7 Nov 2026): 37 ranking
  keywords, about 45 organic visits a month, one keyword in the top ten. That is stale. A fresh 16-month
  Search Console export is needed.
- Keyword volumes in the repo came from a search-index tool, labelled as estimates. No volume in any
  deliverable will be presented as exact.

## 5. Performance (last measured, 3-run median, production)

Home 90, AutoCAD 86, Microsoft 365 94, blog post 89. LCP about 2.7 to 3.8 s against a 2.5 s target.
After two rounds of speed work the remaining LCP cost is mostly hosting and image weight; I
recommended stopping speed work. Re-measure after any hero or animation work.

## 6. Gap analysis against the brief

Already done (do not redo): header with mega menu and mobile nav; homepage shelves and product tiles;
brand-page sidebar; tabbed product pages with Plans & pricing; filters, sort, search, pagination
(listing code exists; per-filter behaviour **unverified** in this audit); enquiry basket, bulk and quick
forms, WhatsApp, callback; comparison tables on category pages; FAQ accordions with schema; testimonials
component (real reviews only); content clusters (pillar, category, product, blog).

Real gaps:
1. **Product images**: 284 products have none. Needs official publisher/vendor artwork or licensed
   assets. I cannot fabricate or scrape these. Highest visual payoff.
2. **Motion**: no cinematic hero, parallax, sticky storytelling, page transitions, or product
   comparison drawer. This needs a decision on a library (recommendation: CSS plus the existing
   Intersection Observer helper; add Motion only if a specific interaction needs it).
3. **Staging**: none. A redesign of every page should not go straight to production.
4. **Search Console / GA4 baseline and monthly dashboard**: not in the repository.
5. **Case studies page** and a **resources hub** for the homepage: not verified as present.
6. **Brand pages** for brands with no products (51 of 64) are intentionally noindexed and out of the
   sitemap; the priority list (HP, Dell, Lenovo, Cisco, etc.) needs checking against which of these have
   a catalogue behind them.
7. **Design system documentation**: tokens exist in `globals.css`, but there is no single reference page.

## 7. Constraints I will hold to

Existing URLs unchanged; 301 only if a URL must move, one hop, with a mapping sheet. No Product schema
without a real price. No invented prices, stock, reviews, partner tiers, authorisations or testimonials.
No copying of Wroffy's text, code or images. No production deploy without your explicit "merge and
deploy". No fabricated search volumes or ranking promises.

## 8. Access and decisions needed from you

1. **Staging**: approve a second environment (an extra VM or container on the same host with its own
   database copy and `noindex`). Without it, I will keep shipping in small reviewed pull requests, as now.
2. **Search Console and GA4**: authorise export. A read connection exists in this session's tools; I can
   pull the last 16 months of queries and landing pages if you confirm that property is the one to use.
3. **Images**: supply official vendor artwork (Microsoft, Adobe, Autodesk, Zoho partner asset packs) or
   approve licensed stock for generic categories.
4. **Palette**: the brief asks for charcoal, white and an accent, "not blue-heavy". Today's site uses a
   blue and orange palette with green buttons. Confirm the accent colour before I restyle.
5. **Priority order** for the remaining stages (suggested below).

## 9. Suggested next stages (each a separate PR, none deployed without approval)

1. Search Console baseline export and keyword-to-page map (data only, no site change).
2. Product image pass for the 284 gaps, starting with the 90 priced products.
3. Motion pass: hero, scroll reveals, product-tile interactions, comparison drawer, reduced-motion safe.
4. Design-system reference page and tokens, then palette change after your accent decision.
5. Listing and product-page QA across devices, then service and industry pages.
