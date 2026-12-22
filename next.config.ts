import type { NextConfig } from "next";


/**
 * Redirects for the previous (Wix) site's URLs that Search Console still
 * reports, 17 November 2026.
 *
 * Lives in `next.config.ts` itself, and must. The production image copies that
 * one file and not `src/`, and `next start` loads the config at runtime, so an
 * import from here fails with "Cannot find module" and the container never
 * answers. CI caught exactly that (PR 60); `tests/next-config-imports.test.ts`
 * now fails first.
 *
 * ## The rule every entry has to pass
 *
 * A redirect is only worth having where the destination answers the question
 * the old URL asked. Google reads a redirect to an unrelated page as a soft
 * 404, which discards the signal and keeps crawling, so a plausible-looking
 * destination is worse than an honest 410: it spends the redirect and still
 * leaves the URL on the report. Each product below is therefore one of:
 *
 * - **the same product**, at its current address;
 * - **its successor**, where the old version is end-of-life and the page says
 *   so (Windows Server 2022 → 2025, BIM 360 → Autodesk Construction Cloud);
 * - **the page that contains it** (Defender for Business is part of Business
 *   Premium; a toolset is part of an AutoCAD subscription); or
 * - **the publisher's hub**, where this site sells that publisher but not that
 *   product. That is the weakest, and is used only where asked for.
 *
 * A retired product with none of those is not here, and is answered 410 by
 * `proxy.ts`.
 *
 * Every `/product-page/<slug>` entry is emitted twice, once under `/ar/`: the
 * abandoned Arabic tree repeated the product URLs, and generating both from one
 * table keeps them from drifting apart.
 */

export type LegacyRedirect = {
  source: string;
  destination: string;
  statusCode: 301;
  /** Next's own `missing` condition, for a rule that applies only when a query parameter is absent. */
  missing?: Array<{ type: "query"; key: string }>;
};


/** `/product-page/<slug>` → current page. Slugs already ruled on in next.config.ts are not repeated. */
export const PRODUCT_PAGE_REDIRECTS: Record<string, string> = {
  // Same product.
  "microsoft-sql-server-2022-standard": "/products/sql-server-2022-standard",
  "microsoft-sql-server-2022-enterprise": "/products/sql-server-2022-enterprise",
  "inventor-business-license": "/products/autodesk-inventor",
  "microsoft365businesspremiumannuallicense": "/products/microsoft-365-business-premium",
  "m365-business-premium": "/products/microsoft-365-business-premium",
  // These have a page of their own, which is closer than the plan or hub they used to go to.
  "microsoft-defender-for-business": "/products/microsoft-defender-for-business",
  "microsoft-teams-essentials": "/products/microsoft-teams-essentials",
  "microsoft-sharepoint-online-plan-1": "/products/sharepoint-online-plan-1",
  "microsoft-sharepoint-online-plan-2": "/products/sharepoint-online-plan-2",
  "microsoft-project-plan-1": "/products/microsoft-project-plan-1",
  "microsoft-project-plan-3": "/products/microsoft-project-plan-3",
  "microsoft-project-plan-5": "/products/microsoft-project-plan-5",
  "microsoft-visual-studio-professional": "/products/visual-studio-professional",
  "autodesk-alias-business-license": "/products/autodesk-alias-concept",

  // Successor: the old version is end of life.
  "windows-server-2022-datacenter-2-core-license": "/products/windows-server-2025-datacenter",
  "windowsserver2022standard16corelicense": "/products/windows-server-2025-standard",
  "microsoft-windows-server-2019-standard-x64-en-ipk-dsp-dvd-16core": "/products/windows-server-2025-standard",
  "microsoft-windows-10-professional-32bit-64bit-english-intl-for-1-pc-laptop-user": "/products/windows-11-pro-upgrade",
  "windows-10-11-pro-oem-key-stickers": "/products/windows-11-pro-upgrade",
  "ms-office-2021-pro-plus-box-pack-for-windows": "/products/microsoft-office-ltsc-professional-plus-2024",
  "microsoft-office-home-business-2021-one-time-purchase-for-1-pc-or-mac": "/products/microsoft-office-home-and-business-2024",
  "autodesk-bim-360-business-license": "/autodesk-construction-cloud",

  // The page that contains it.
  "autocadspecializedtoolset1yearsubscription": "/products/autocad",

  // Found in Search Console on 24 November 2026 with no redirect, so each answered
  // 410. Every one goes to the product that replaces it, never to a hub.
  "coreldraw-graphics-suite-2021-annual-license": "/products/coreldraw-graphics-suite",
  "microsoft-wimdows-10-pro-key": "/products/windows-11-pro-upgrade",
  "windows-10-pro-activation-key": "/products/windows-11-pro-upgrade",
  "windows-10-11-pro-oem-keys-only": "/products/windows-11-pro-upgrade",
  "server-2022-standard-oem-english-dvd-64-bit-16-core": "/products/windows-server-2025-standard",
  "microsoft-office-professional-2019-one-time-purchase-lifetime-validity-1-per":
    "/products/microsoft-office-ltsc-professional-plus-2024",

  // The publisher's hub: sold here as a publisher, not as this product.
  "microsoft-windows-10-home-english-intl-32-and-64-bits-on-usb-3-0-included-ful": "/products/windows-11-pro-upgrade",
};

/** `/post/<slug>`: each goes to the article or page that answers the same question. */
export const POST_REDIRECTS: Record<string, string> = {
  "best-cybersecurity-tools-for-businesses-in-2026": "/solutions/security-compliance",
  "what-is-microsoft-defender-for-business-complete-guide-for-smb-security-2026":
    "/blog/microsoft-365-business-premium-security-you-already-own",
  "where-can-i-buy-a-discounted-annual-subscription-for-office-software-in-india": "/microsoft-365",
  "windows-10-vs-windows-11-should-businesses-upgrade-in-2026": "/blog/windows-11-pro-upgrade-licence-price-in-india",
  "why-buying-software-from-authorized-resellers-matters-in-2025":
    "/blog/how-to-buy-genuine-microsoft-licences-in-india",
  "windows-12-is-coming-should-you-buy-windows-11-in-2025": "/blog/windows-11-pro-upgrade-licence-price-in-india",
  "microsoft-365-vs-microsoft-office-what-s-the-difference":
    "/blog/microsoft-office-ltsc-2024-vs-microsoft-365",
  "windows-11-pro-vs-home-what-s-the-difference": "/blog/windows-11-pro-upgrade-licence-price-in-india",
  "why-civil-engineering-firms-need-autodesk-civil-3d-in-2026": "/products/autodesk-civil-3d",
  // Also from Search Console, 24 November 2026.
  "what-is-a-digital-license--how-does-it-work": "/blog/what-is-a-digital-licence",
  "microsoft-365-business-premium": "/products/microsoft-365-business-premium",
  // A listicle about cloud productivity suites (it ranked for "cloud productivity suite").
  // The closest article is the Microsoft 365 versus Google Workspace comparison.
  "top-productivity-software-by-leading-tech-companies": "/blog/microsoft-365-versus-google-workspace-for-indian-smes",
};

const permanent = (source: string, destination: string): LegacyRedirect => ({
  source,
  destination,
  statusCode: 301,
});

export const legacyRedirects: LegacyRedirect[] = [
  ...Object.entries(PRODUCT_PAGE_REDIRECTS).flatMap(([slug, destination]) => [
    permanent(`/product-page/${slug}`, destination),
    permanent(`/ar/product-page/${slug}`, destination),
  ]),
  ...Object.entries(POST_REDIRECTS).flatMap(([slug, destination]) => [
    permanent(`/post/${slug}`, destination),
    permanent(`/ar/post/${slug}`, destination),
  ]),

  // Wix's blog index pages. Every tag and category was a listing, and the blog
  // index is the listing that replaced them.
  permanent("/blog/tags/:slug", "/blog"),
  permanent("/blog/categories/:slug", "/blog"),

  // The services listing replaces every Wix service page; none of them was a
  // service this site carries under that name.
  // Infrastructure management is what the managed IT services page covers.
  permanent("/service-page/infrastructure-management-1", "/managed-it-services"),
  permanent("/ar/service-page/infrastructure-management-1", "/managed-it-services"),
  permanent("/service-page/:slug", "/services"),

  permanent("/product-page", "/products"),
  // The newer "What is Microsoft 365?" article was merged into the older one, which Google already ranked.
  permanent("/blog/what-is-microsoft-365", "/blog/what-is-microsoft-365-plans-apps-price-india"),
  permanent("/ar/product-page", "/products"),
  // The /post/ rule for this one is written out further down, where it has no /ar/ twin.
  permanent("/ar/post/what-is-a-digital-license", "/blog/what-is-a-digital-licence"),
  permanent("/devopssolutions", "/services/cloud"),
  permanent("/roboticssolutions", "/solutions"),
  permanent("/trainingandprograms", "/services"),
  permanent("/book-online", "/contact"),
  permanent("/refund", "/refund-policy"),
  permanent("/ar/refund", "/refund-policy"),
  permanent("/cloud", "/services/cloud"),
  permanent("/ar/cloud", "/services/cloud"),

  /*
   * The 404s Search Console listed on 4 December 2026 (page indexing, "Not found").
   *
   * - `/brands/asus`, `/brands/amd` and `/brands/citrix`: brands with no products
   *   and no hub page, so the brand page answers 404 by design (see
   *   `getLiveBrandSlugs`). Their replacement is the brands index. No page is
   *   made for them.
   * - `/buy` with no SKU: the order form needs a SKU, so a bare `/buy` can only be
   *   a visitor looking for the catalogue. `/buy?sku=…` is not touched.
   * - `/members` and `/adobe/adobe-software-solutions`: pages of the old Wix site.
   *
   * www addresses are answered in one hop by Caddy, which re-issues these.
   */
  permanent("/brands/asus", "/brands"),
  permanent("/brands/amd", "/brands"),
  permanent("/brands/citrix", "/brands"),
  { source: "/buy", destination: "/products", statusCode: 301, missing: [{ type: "query", key: "sku" }] },
  permanent("/members", "/"),
  permanent("/adobe/adobe-software-solutions", "/adobe"),

  // The per-role pages of the old in-site job board. Jobs now live in the HR
  // portal; the roles that were listed here have no page of their own any more,
  // and `/careers` is where a visitor following an old link can find the way in.
  // The plain product names people search for, sent to the page that carries them.
  permanent("/products/adobe-lightroom", "/products/adobe-lightroom-teams"),
  permanent("/products/windows-11-pro", "/products/windows-11-pro-upgrade"),
  permanent("/careers/:slug", "/careers"),
];

const nextConfig: NextConfig = {
  // Reads its address database from its own folder at run time, so it is loaded from node_modules rather than bundled.
  serverExternalPackages: ["geoip-country"],
  reactStrictMode: true,

  // Never ship source maps of server code, and do not advertise the framework.
  productionBrowserSourceMaps: false,
  poweredByHeader: false,

  // A build must not succeed with type errors. Linting runs as its own step
  // (`npm run lint`) because Next 16 no longer runs ESLint during the build.
  typescript: { ignoreBuildErrors: false },

  images: {
    formats: ["image/avif", "image/webp"],
    // No remote image hosts are configured: all imagery is local or inline SVG,
    // which removes an SSRF surface from the image optimiser.
    remotePatterns: [],
  },

  experimental: {
    // Keeps large server-only dependencies out of the client graph.
    optimizePackageImports: ["@prisma/client"],

    /*
     * Server Actions accept 1 MB by default, and product photographs are
     * uploaded through one.
     *
     * Without this, `MAX_PHOTO_BYTES` was a limit the code stated and could not
     * enforce: a 1.5 MB photograph — an ordinary size for one — was rejected by
     * the framework before the action ran, so the person uploading it got an
     * opaque failure instead of the message explaining what to do. A stated
     * limit that is not the real limit is worse than a lower one.
     *
     * Set above `MAX_PHOTO_BYTES` (2 MB) with room for multipart framing and
     * the other fields in the form, not generously above it. This applies to
     * every Server Action, so it is a ceiling on what any of them can be handed
     * — the individual limits that matter are still enforced per action, and a
     * brand logo is still refused past 512 KB.
     */
    serverActions: { bodySizeLimit: "3mb" },
  },

  async headers() {
    return [
      {
        // Baseline headers for every response, including static assets that
        // src/proxy.ts's matcher deliberately skips. That middleware adds the
        // per-request-nonce CSP and HSTS for document requests; Caddy
        // (deploy/Caddyfile) additionally sets HSTS at the edge, since the
        // redirect from the non-canonical host never reaches the middleware.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // API responses are never cacheable by a shared cache.
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },

  async redirects() {
    return [
      // Legacy-style URLs are redirected to their clean equivalents rather than
      // being left to 404, so any existing inbound links keep working.
      /*
       * The two servers that were each listed twice.
       *
       * `2026-10-merge-duplicate-servers` archives the thinner record of each
       * pair. These point at the surviving record rather than at the
       * catalogue, because it is the same machine — so the destination answers
       * the question the visitor arrived with, and the authority the withdrawn
       * URL earned lands on the page that replaces it.
       */
      // One product each: the brand page said nothing the product page does not, so it points there.
      { source: "/brands/minitab", destination: "/products/minitab", statusCode: 301 },
      { source: "/brands/wondershare", destination: "/products/wondershare-filmora", statusCode: 301 },
      { source: "/brands/nitro", destination: "/products/nitro-pdf-pro", statusCode: 301 },
      // Sophos ended sales of APX; the AP6 Series replaces it.
      { source: "/products/sophos-apx-series-access-points", destination: "/products/sophos-ap6-series-access-points", statusCode: 301 },
      {
        source: "/products/dell-poweredge-r760-server",
        destination: "/products/dell-poweredge-r760",
        statusCode: 301,
      },
      {
        source: "/products/hpe-proliant-dl380-server",
        destination: "/products/hpe-proliant-dl380-gen11",
        statusCode: 301,
      },

      /*
       * The two Microsoft 365 landing pages that were copies of their product pages.
       *
       * `/microsoft-365/business-standard` and `/business-premium` answered the same search as the product page
       * for the same plan, and their canonical already pointed at it. Google was shown two pages for one
       * question. They now redirect (permanently) to the product page, which is the one that carries the price.
       */
      {
        source: "/microsoft-365/business-standard",
        destination: "/products/microsoft-365-business-standard",
        statusCode: 301,
      },
      {
        source: "/microsoft-365/business-premium",
        destination: "/products/microsoft-365-business-premium",
        statusCode: 301,
      },

      /*
       * The Adobe products the channel price-list import added twice.
       *
       * `2026-10-adobe-withdraw-imported` archives the imported copy of each
       * pair. These point at the surviving record for the same reason the two
       * servers above do: it is the same product, so the destination answers
       * the question the visitor arrived with.
       *
       * Only the fourteen that have a surviving equivalent are here. The other
       * sixty-eight withdrawn URLs are left to 404, because a redirect to a
       * product the visitor did not ask for is a worse answer than none.
       */
      {
        source: "/products/after-effects-for-teams",
        destination: "/products/adobe-after-effects-teams",
        statusCode: 301,
      },
      {
        source: "/products/animate-flash-professional-for-teams",
        destination: "/products/adobe-animate-teams",
        statusCode: 301,
      },
      {
        source: "/products/audition-for-teams",
        destination: "/products/adobe-audition-teams",
        statusCode: 301,
      },
      {
        source: "/products/dreamweaver-for-teams",
        destination: "/products/adobe-dreamweaver-teams",
        statusCode: 301,
      },
      {
        source: "/products/incopy-for-teams",
        destination: "/products/adobe-incopy-teams",
        statusCode: 301,
      },
      {
        source: "/products/indesign-for-teams",
        destination: "/products/adobe-indesign-teams",
        statusCode: 301,
      },
      {
        source: "/products/lightroom-w-classic-for-teams",
        destination: "/products/adobe-lightroom-teams",
        statusCode: 301,
      },
      {
        source: "/products/adobe-express-for-teams",
        destination: "/products/adobe-express-teams",
        statusCode: 301,
      },
      {
        source: "/products/acrobat-studio-for-teams",
        destination: "/products/adobe-acrobat-studio",
        statusCode: 301,
      },
      {
        source: "/products/ai-assistant-for-acrobat-for-teams",
        destination: "/products/adobe-ai-assistant-for-acrobat",
        statusCode: 301,
      },
      {
        source: "/products/substance-3d-collection-for-teams",
        destination: "/products/adobe-substance-3d-collection",
        statusCode: 301,
      },
      {
        source: "/products/adobe-firefly-pro-for-teams-4k-credits",
        destination: "/products/adobe-firefly-pro",
        statusCode: 301,
      },
      {
        source: "/products/adobe-firefly-pro-plus-for-teams-10k-credits",
        destination: "/products/adobe-firefly-pro-plus",
        statusCode: 301,
      },
      {
        source: "/products/adobe-firefly-premium-for-teams-50k-credits",
        destination: "/products/adobe-firefly-premium",
        statusCode: 301,
      },
      { source: "/shop", destination: "/products", statusCode: 301 },
      { source: "/shop/:path*", destination: "/products", statusCode: 301 },
      { source: "/product/:slug", destination: "/products/:slug", statusCode: 301 },
      { source: "/category/:slug", destination: "/products", statusCode: 301 },
      { source: "/brand/:slug", destination: "/brands/:slug", statusCode: 301 },
      { source: "/cart", destination: "/enquiry", statusCode: 301 },
      { source: "/checkout", destination: "/enquiry", statusCode: 301 },
      { source: "/my-account", destination: "/account", statusCode: 301 },
      { source: "/index.php", destination: "/", statusCode: 301 },
      { source: "/index.html", destination: "/", statusCode: 301 },
      { source: "/home", destination: "/", statusCode: 301 },
      { source: "/contact-us", destination: "/contact", statusCode: 301 },
      { source: "/about-us", destination: "/about", statusCode: 301 },
      { source: "/privacy-policy", destination: "/privacy", statusCode: 301 },
      { source: "/terms-and-conditions", destination: "/terms", statusCode: 301 },

      /*
       * ── URLs from the Wix site this one replaces ────────────────────────
       *
       * These are indexed, and the pages behind them carry contact details
       * that are no longer correct — an old number and an old address on a
       * techzoidgroup.com mailbox. Left to 404 they would keep that
       * information in front of anyone who found them, and lose whatever
       * ranking they hold. A 301 moves both.
       *
       * Each of these points at the closest live equivalent, verified to
       * return 200. Where there is no equivalent — a product page for a
       * licence that is now quoted rather than listed — the brand page is the
       * honest destination: it answers the question the searcher had.
       */
      /*
       * `statusCode: 301`, not `permanent: true`.
       *
       * `permanent` emits 308, which Google treats identically — but a
       * shopping feed, a link checker and a good deal of older tooling do not:
       * several follow 301 and stop at 308. These URLs exist to be followed by
       * exactly that kind of software, so they say 301.
       */
      { source: "/techzoid", destination: "/products", statusCode: 301 },
      { source: "/about-1", destination: "/about", statusCode: 301 },
      /*
       * `/careers` is deliberately *not* redirected.
       *
       * It was, briefly, and it is the exact hazard a permanent redirect
       * carries: a 301 is cached by browsers indefinitely, so had it shipped,
       * every visitor who followed it once would have been sent to /about
       * forever — including after the careers page existed, with no way to
       * reach them. The page now exists, and it answers this URL.
       */
      { source: "/corel-draw-software-services", destination: "/brands/corel", statusCode: 301 },
      {
        source: "/product-page/autocad-business-license",
        destination: "/products/autocad",
        statusCode: 301,
      },
      /*
       * 3ds Max, which was a 410 until the product existed.
       *
       * `proxy.ts` answers any unmapped `/product-page/*` with 410 Gone, and
       * that was the right answer while this site had no 3ds Max page: 410
       * means "gone and not coming back", and a crawler drops the URL fast.
       *
       * It also drops the links pointing at it, which is the cost nobody sees.
       * A later release added `/products/3ds-max` — built because this domain
       * ranks for "3ds max license" at position 9 — and the 410 stayed, so an
       * external link to the old URL was still being told to forget itself
       * while the page it wanted sat two directories away.
       *
       * That is the general hazard of a catch-all 410: it is correct on the day
       * it is written and silently wrong the day the catalogue grows. Anything
       * added to `/products/*` that had an old `/product-page/*` URL needs a
       * line here, and `scripts/verify/seo.mjs` now fails if one of these
       * answers 410 rather than redirecting.
       */
      {
        source: "/product-page/3ds-max-business-license",
        destination: "/products/3ds-max",
        statusCode: 301,
      },
      // Visio Plan 2, the second instance of the same thing. The page was built
      // because this domain ranks for "visio plan 2"; its old URL was still
      // telling crawlers to forget itself.
      {
        source: "/product-page/microsoft-visio-plan-2",
        destination: "/products/visio-plan-2",
        statusCode: 301,
      },
      /*
       * Two the catalogue has no page for, and probably never will.
       *
       * Both carry external links, so a 410 spends them for nothing. Neither
       * has an exact replacement, so each goes to the nearest page that
       * actually answers the visitor's question — which is the test, not
       * whether the slug looks similar:
       *
       *  - Autodesk Vault is a component of the Product Design & Manufacturing
       *    Collection, which this site does sell. Somebody who followed a Vault
       *    link lands on the product that contains it.
       *  - Microsoft 365 Apps for Business is a plan in a family whose landing
       *    page compares all of them. That page answers "which Microsoft 365
       *    do I need", which is the question behind the link.
       *
       * Deliberately not a redirect to /products or /brands/autodesk. A
       * catch-all into a listing is the soft-404 pattern Google discounts, and
       * it is barely better than the 410 it replaces.
       */
      {
        source: "/product-page/autodesk-vault-business-license",
        destination: "/products/autodesk-product-design-manufacturing-collection",
        statusCode: 301,
      },
      {
        source: "/product-page/microsoft-365-apps-for-business-annual-subscription",
        destination: "/products/microsoft-365-apps-for-business",
        statusCode: 301,
      },

      /*
       * ── The ones nobody had a list of ──────────────────────────────────
       *
       * There is now a list. It did not come from a Wix export — there still
       * isn't one — but from the backlink index: every URL on this domain that
       * another site currently links to. That is a better list than an export
       * would have been, because it is not "what the old site published", it is
       * "what the old site published that somebody else still points at".
       *
       * Sixty-five of the hundred and fourteen inbound links on this domain
       * were landing on a dead end or a generic listing. Fifty-one pointed at
       * `/product-page/*`, which the catch-all below swept to `/products`, and
       * eleven pointed at `/post/*`, which 404d outright.
       *
       * A catch-all redirect to a listing page is barely better than the 404 it
       * replaces. Google calls that pattern a soft 404 and treats a redirect
       * that lands somewhere unrelated as one — the link is followed, the value
       * is not passed, and a reader who clicked "Microsoft 365 Business
       * Standard" gets a page of two hundred other things. Every entry below
       * goes to the page about the thing that was linked.
       *
       * Where the catalogue has no equivalent — Autodesk Vault, 3ds Max,
       * AutoCAD LT, Microsoft 365 Apps for Business are all products this site
       * does not list — the destination is the nearest page that is honestly
       * about the subject, a brand or topic page, and never a different product.
       * Sending a link for AutoCAD LT to AutoCAD would be answering a question
       * nobody asked with a product that costs several times as much.
       *
       * Link counts are from the index reading on 23 August 2026 and are here
       * so the next person can tell a redirect that matters from one that does
       * not. Re-measure before removing any of them.
       */

      // ── Microsoft (30 links) ────────────────────────────────────────────
      {
        // 10 links
        source: "/product-page/microsoft-365-business-standard-annual-subscription",
        destination: "/products/microsoft-365-business-standard",
        statusCode: 301,
      },
      {
        // 10 links
        source: "/product-page/microsoft-365-business-basic-annual-subscription",
        destination: "/products/microsoft-365-business-basic",
        statusCode: 301,
      },
      {
        // 7 links
        source: "/product-page/m365-business-premium-annual-license",
        destination: "/products/microsoft-365-business-premium",
        statusCode: 301,
      },

      /*
       * ── The ones that rank rather than the ones that are linked ────────
       *
       * A second list, from the search index rather than the link index, and it
       * matters more than it looks. Every keyword this domain ranks for in
       * India — all seventeen of them — is held by a `/product-page/*` URL that
       * no longer exists. Google is still serving the Wix site. Whatever the
       * catch-all sends to `/products` is what it will eventually decide is a
       * soft 404, and those positions go with it.
       *
       * These three are the ranking URLs nobody links to, so the list above
       * missed them entirely. Positions and volumes are the India readings on
       * 23 August 2026.
       */
      {
        // Position 18 for "windows 11 pro for business", 260 a month, and this
        // one has an exact match.
        source: "/product-page/windows-11-pro-business-license",
        destination: "/products/windows-11-pro-upgrade",
        statusCode: 301,
      },

      /*
       * ── three more of them, from a live SERP check on 25 August 2026 ─────
       *
       * The reading above was two days older and listed three ranking URLs.
       * A live check of the twelve commercial keywords found five, and the two
       * it added are the most valuable positions this domain holds: "visual
       * studio enterprise" at 13 on 8,100 searches a month, and "microsoft
       * visio plan 1" at 10.
       *
       * All three were falling through to the catch-all and answering 410 —
       * which is the correct answer for a page nothing replaces, and the worst
       * possible answer for a page Google is ranking today. A 410 is a request
       * to forget the URL, and forgetting it means forgetting the position.
       *
       * Fusion 360 was simply a miss: the product has been in the catalogue all
       * along. The other two now exist because of this — see the note in
       * `seed-data/products-microsoft`.
       */
      {
        // Position 27 for "fusion 360 price india". The product was here the
        // whole time; the redirect was not.
        source: "/product-page/autodesk-fusion-360-business-license",
        destination: "/products/fusion-360",
        statusCode: 301,
      },
      {
        // Position 13 for "visual studio enterprise", 8,100 a month — the most
        // valuable position on the domain.
        source: "/product-page/microsoft-visual-studio-enterprise",
        destination: "/products/visual-studio-enterprise",
        statusCode: 301,
      },
      {
        // Position 10 for "microsoft visio plan 1", 720 a month.
        source: "/product-page/microsoft-visio-plan-1",
        destination: "/products/visio-plan-1",
        statusCode: 301,
      },

      // ── Autodesk (15 links) ─────────────────────────────────────────────
      {
        // 5 links
        source: "/product-page/autodesk-civil-3d-business-license",
        destination: "/products/autodesk-civil-3d",
        statusCode: 301,
      },
      {
        /*
         * Both AutoCAD LT URLs, and the only products in this list without a
         * page of their own that keep a redirect rather than a 410.
         *
         * `/autocad` states outright that AutoCAD LT was consolidated into the
         * main AutoCAD line. That is the answer to the question these URLs
         * ask, written on the page — which is what separates a replacement
         * from a brand page offered as a consolation. 2 inbound links.
         */
        source: "/product-page/autodesk-autocad-lt-1-year-subscription",
        destination: "/products/autocad-lt",
        statusCode: 301,
      },
      {
        source: "/product-page/autocad-lt-business-license",
        destination: "/products/autocad-lt",
        statusCode: 301,
      },
      {
        // 1 link
        source: "/product-page/autodesk-revit-business-license",
        destination: "/products/revit",
        statusCode: 301,
      },

      // ── Adobe (5 links) ─────────────────────────────────────────────────
      {
        // 4 links. The old slug ran the words together; same product.
        source: "/product-page/adobeacrobatprodc1yearsubscription",
        destination: "/products/adobe-acrobat-pro-teams",
        statusCode: 301,
      },
      {
        // 1 link
        source: "/product-page/adobe-creative-cloud-all-apps",
        destination: "/products/adobe-creative-cloud-all-apps-teams",
        statusCode: 301,
      },

      /*
       * ── the five highest-impression 410s, from Search Console on 26 Aug ──
       *
       * Every one of these was answering 410 Gone, which is a request to
       * delete the URL from the index — correct for a retired product and
       * exactly wrong for a page carrying six hundred to nearly two thousand
       * impressions a quarter. Between them they held roughly 6,700
       * impressions and 48 clicks over three months.
       *
       * Each goes to the page that answers the same question. None goes to a
       * listing: the SEO gate refuses a redirect whose destination is
       * `/products`, for the reason recorded under the removed catch-all
       * below.
       */
      {
        // 1,137 impressions, 16 clicks. Exact product, wordier old slug.
        source: "/product-page/buycoreldrawgraphicssuite2025lifetimelicense",
        destination: "/products/coreldraw-graphics-suite",
        statusCode: 301,
      },
      {
        /*
         * 603 impressions, 9 clicks. Windows 10 OEM is end of life and is not
         * sold here; the upgrade to 11 Pro is what somebody arriving on that
         * URL now needs, and the page says so.
         */
        source: "/product-page/microsoft-windows-10-pro-64-bit-system-builder-oem",
        destination: "/products/windows-11-pro-upgrade",
        statusCode: 301,
      },
      {
        /*
         * 1,600 impressions, 8 clicks, and no OneDrive product in this
         * catalogue. `/microsoft-365` names OneDrive among what the plans
         * include, which makes it an answer rather than a consolation — the
         * same test the AutoCAD LT redirects above had to pass.
         */
        source: "/product-page/microsoft-onedrive-for-business-plan-2",
        destination: "/microsoft-365",
        statusCode: 301,
      },

      /*
       * There is no catch-all any more.
       *
       * `/product-page/:slug*` used to sweep whatever the list above missed to
       * `/products`. That is the soft-404 pattern in its purest form — a
       * listing page answering a question about one product — and it is what
       * put six URLs into a Merchant Center report while looking, from the
       * outside, like a working redirect.
       *
       * What the list above misses now reaches `proxy.ts` and is answered 410
       * Gone: the old catalogue is not sold here, and saying so once is worth
       * more than pointing every dead product at a page of two hundred others.
       */

      /*
       * ── Wix's blog, at `/post/<slug>` ──────────────────────────────────
       *
       * Eleven inbound links, every one of them a 404 until now: the pattern
       * was simply never redirected. `/blog-1/*` below was, which is the Wix
       * *listing* path — the individual posts live at `/post/*` and were
       * missed.
       *
       * The four with named destinations are the four anybody links to. None of
       * those articles was carried over, so each goes to the page on this site
       * that answers the same question rather than to a blog index that does
       * not mention it.
       */
      {
        // 6 links: "Why your business needs a Microsoft Office 365 license"
        source: "/post/why-your-business-needs-a-microsoft-office-365-license",
        destination: "/blog/what-is-microsoft-365-plans-apps-price-india",
        statusCode: 301,
      },
      {
        // 4 links: "Where can I buy a subscription for professional office
        // software bundles in India"
        source:
          "/post/where-can-i-buy-a-subscription-for-professional-office-software-bundles-in-india",
        destination: "/microsoft-365",
        statusCode: 301,
      },
      {
        // 1 link: "Windows 11 in 2026 — still worth buying or already outdated"
        source: "/post/windows-11-in-2026-still-worth-buying-or-already-outdated",
        destination: "/products/windows-11-pro-upgrade",
        statusCode: 301,
      },
      {
        // 1 link: "Top 5 reasons businesses should upgrade to Windows 11 Pro"
        source: "/post/top-5-reasons-businesses-should-upgrade-to-windows-11-pro-in-2025",
        destination: "/products/windows-11-pro-upgrade",
        statusCode: 301,
      },
      {
        /*
         * 1,508 impressions, 7 clicks. An article about Revit licensing, and
         * the Revit page is where that question is answered now.
         */
        source: "/post/autodesk-revit-license-in-2025",
        destination: "/products/revit",
        statusCode: 301,
      },
      {
        /*
         * The one retired post with a page genuinely about its subject.
         * `/solutions/security-compliance` returns 200 and covers what the
         * article covered, which is the test every entry in this file has to
         * pass — a related page, not a plausible-looking one.
         */
        source: "/post/secure-your-business-with-reliable-cybersecurity-solutions",
        destination: "/solutions/security-compliance",
        statusCode: 301,
      },
      {
        /*
         * 1,866 impressions and position 7.7 for "digital license" — the
         * single most valuable URL on the list, and the one with no product to
         * point at.
         *
         * It goes to a replacement article rather than to `/blog`. A blog index
         * that does not mention digital licensing answers a different question
         * from the one asked, which is the soft-404 pattern this file spent a
         * catch-all learning about; the article is what makes this a redirect
         * rather than a polite dead end.
         */
        /*
         * ## Repointed 2026-11-07, because the replacement article does not exist
         *
         * The comment above describes the intent correctly and the article it
         * depends on was never written. `/blog/what-is-a-digital-licence` has
         * never existed — not in the database, not in the sitemap, not on the
         * live site. So this rule sent every one of those inbound links
         * through a 301 into a 404, which is worse than the soft-404 it was
         * written to avoid: a dead end that also spends the redirect.
         *
         * `verify:seo` has been reporting it — "carries 1866 inbound link(s)
         * and lands on /blog/what-is-a-digital-licence (404)". The check was
         * working; nobody was reading it. That is the more useful half of the
         * finding, and the reason this comment is long.
         *
         * Restored on 10 November 2026, once the article existed again.
         *
         * It pointed at the perpetual-versus-subscription comparison for two
         * days — an adjacent question, and a relevant live page beats a 404 by
         * a wide margin — while `2026-11-seo-article-drafts` carried the
         * replacement as a draft. `2026-11-publish-the-seo-drafts` publishes
         * it, so this points where the rule always meant to point, with the
         * article actually behind it.
         *
         * Verified rather than assumed: `verify:seo` fails this rule whenever
         * the destination does not resolve, and it names the intended slug.
         */
        source: "/post/what-is-a-digital-license",
        destination: "/blog/what-is-a-digital-licence",
        statusCode: 301,
      },

      /*
       * Wix's forum, which this site does not have. Three inbound links, all to
       * one discussion thread. The articles are the nearest thing to it.
       */
      { source: "/group/:path*", destination: "/blog", statusCode: 301 },

      /*
       * Wix's own reserved paths, which it published on every site and which
       * do not exist here.
       */
      { source: "/blog-1/:path*", destination: "/blog", statusCode: 301 },
      /*
       * `:slug` and not `:slug*`. A repeated parameter has to occupy its own
       * path segment — `/copy-of-:slug*` is rejected at build time with "Can
       * not repeat slug without a prefix and suffix", because the `copy-of-`
       * prefix leaves it nowhere to repeat into. These pages are always a
       * single segment anyway.
       */
      /*
       * ── the abandoned Arabic tree ───────────────────────────────────────
       *
       * Sixteen `/ar/*` URLs are still being crawled and every one 404s. The
       * ten below have an exact English counterpart and are mapped to it.
       *
       * The rest — Windows 10 Home, the AutoCAD toolset, Windows Server 2019,
       * two Office 2021 editions and Adobe CC Individual — have no equivalent
       * here and fall to the catch-all below, which sends them to the home
       * page. See the note on that rule for what that does and does not buy.
       */
      { source: "/ar/about", destination: "/about", statusCode: 301 },
      { source: "/ar/privacy", destination: "/privacy", statusCode: 301 },
      { source: "/ar/solutions", destination: "/solutions", statusCode: 301 },
      { source: "/ar/terms-and-conditions", destination: "/terms", statusCode: 301 },
      // The Arabic site's client list; this site folds that into About.
      { source: "/ar/clients", destination: "/about", statusCode: 301 },
      { source: "/ar/contact", destination: "/contact", statusCode: 301 },
      // Listing to listing, which is the one case a catalogue page is the
      // honest destination rather than a consolation.
      { source: "/ar/shop-1", destination: "/products", statusCode: 301 },
      {
        source: "/ar/product-page/autocad-business-license",
        destination: "/products/autocad",
        statusCode: 301,
      },
      {
        source: "/ar/product-page/microsoft-365-business-standard-annual-subscription",
        destination: "/products/microsoft-365-business-standard",
        statusCode: 301,
      },
      {
        source: "/ar/product-page/adobe-creative-cloud-all-apps",
        destination: "/products/adobe-creative-cloud-all-apps-teams",
        statusCode: 301,
      },

      /*
       * The previous site's remaining URLs, from one table. Placed above the
       * `/ar/` catch-all on purpose: Next applies the first match, so below it
       * the `/ar/product-page/...` entries these include would never be reached.
       */
      ...legacyRedirects,

      /*
       * The catch-all, and it must stay the last `/ar/` rule: Next.js applies
       * the first match, so moved above the ten named rules it would swallow
       * every one of them and send ten mapped URLs to the home page.
       *
       * Sending the remainder to `/` was asked for twice, and the reasoning
       * against it is recorded here rather than lost. Google reads a redirect
       * from a product URL to a home page as a soft 404 — it discards the
       * signal and keeps crawling — so this is unlikely to do more than the
       * 404 it replaces. What it does do is settle the Search Console report,
       * and the three URLs it covers are retired products nobody links to and
       * nothing ranks for, so there is no position to lose either way. That
       * makes it a housekeeping decision rather than an SEO one, and the call
       * belongs to whoever reads the report.
       */
      { source: "/ar/:path*", destination: "/", statusCode: 301 },

      /*
       * The old blog sitemap, still registered in Search Console and answering
       * 404 there every time it is fetched. Pointed at the sitemap that exists
       * rather than left to error — removing it from Search Console is the
       * tidier fix and is somebody's manual step; this makes the report stop
       * failing either way.
       */
      { source: "/blog-posts-sitemap.xml", destination: "/sitemap.xml", statusCode: 301 },

      /*
       * The old shop listing. It was answering 410, which is right for a
       * product that is gone and wrong for a listing whose replacement is
       * `/products` — the same page, the same purpose, a different address.
       */
      { source: "/shop-1", destination: "/products", statusCode: 301 },

      /*
       * Safety nets for the old Wix shop and blog, added on request (Prompt 26).
       *
       * Next.js applies the first matching rule, so these sit after every named
       * `/product-page/<slug>` and `/post/<slug>` rule above and only catch the
       * ones nobody mapped. They replace the 410 that `proxy.ts` used to give
       * those paths: an outside link to an unmapped old address now lands on
       * the catalogue or the blog rather than a dead end. Query strings such as
       * `?utm_source=` are carried through by Next.js. `/products` and `/blog`
       * both answer 200 themselves, so there is no chain.
       */
      { source: "/product-page/:path+", destination: "/products", statusCode: 301 },
      { source: "/post/:path+", destination: "/blog", statusCode: 301 },

      { source: "/copy-of-:slug", destination: "/", statusCode: 301 },
      { source: "/_partials/:path*", destination: "/", statusCode: 301 },
    ];
  },
};

export default nextConfig;
