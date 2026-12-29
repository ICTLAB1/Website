import { MAP_PAGES } from "@/lib/office-map";
import { NextResponse, type NextRequest } from "next/server";

import {
  ANALYTICS_CSP,
  ANALYTICS_DEBUG_HOSTS,
  analyticsDebugging,
  analyticsEnabled,
} from "@/lib/analytics";
import { META_CSP, META_ENABLED } from "@/lib/meta";
import { isFilterFlood } from "@/lib/crawl-rules";
import { brandPageExists, brandSlugToRedirect, isSameSiteNavigation } from "@/lib/brand-redirect";
import {
  INDIA_ORIGIN,
  UAE_ORIGIN,
  UAE_WWW,
  bareHost,
  isIndiaOnlyPath,
  isIndiaToolPath,
  isUaePanelPath,
  regionForHost,
  uaeAddressForAePath,
} from "@/lib/region";

/**
 * Request proxy: security headers and Content Security Policy.
 *
 * (`proxy.ts` is the Next.js 16 replacement for the former `middleware.ts`
 * convention; it runs on every matched request before the route handler.)
 *
 * A fresh nonce is generated per request and placed on the request headers so
 * that Next.js applies it to the framework's own inline bootstrap scripts. That
 * lets script-src stay free of 'unsafe-inline'.
 *
 * Note on rendering: the site header renders session state, so pages are
 * already dynamically rendered. Nonce-based CSP therefore costs no static
 * generation that would otherwise have been available; data reads are cached
 * instead (see src/lib/cache.ts).
 */

const SESSION_COOKIE = "ictlab_session";
const CSRF_COOKIE = "csrf_token";

/** URL-safe random token, using the Web Crypto API available in this runtime. */
function randomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/*
 * The payment gateway needs nothing from this policy any more.
 *
 * Razorpay's checkout ran inside these pages: a script from their CDN, an
 * iframe from their domain, XHR to their API, and a `payment` permission for
 * the saved-card and Google Pay options inside that frame. Six origins across
 * three directives, plus a path test to confine them to `/buy` and
 * `/account/orders`, plus the permissions-policy entry.
 *
 * Stripe's hosted Checkout is a redirect. The browser leaves this site, pays on
 * `checkout.stripe.com`, and comes back — and a top-level navigation is not
 * something a content security policy governs. So all of it came out and none
 * of it was replaced. A stored XSS on a product page can no longer frame a
 * payment provider for the simple reason that nothing here can.
 */

function buildCsp(
  nonce: string,
  isDevelopment: boolean,
  allowAnalytics: boolean,
  allowTagDebug: boolean,
  allowMap = false,
): string {
  // Meta's hosts, only where analytics runs and only while the pixel is switched on.
  const metaHosts = META_ENABLED ? META_CSP : { script: [], connect: [], img: [] };
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      // Lets nonce-verified scripts load their own dependencies, and is ignored
      // by browsers too old to understand it.
      "'strict-dynamic'",
      ...(allowAnalytics ? [...ANALYTICS_CSP.script, ...metaHosts.script] : []),
      ...(allowTagDebug ? [...ANALYTICS_DEBUG_HOSTS] : []),
      // Next.js dev tooling evaluates code; never enabled in production.
      ...(isDevelopment ? ["'unsafe-eval'"] : []),
    ],
    // Tailwind emits a stylesheet, but React still sets some inline styles.
    "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      ...(allowAnalytics ? [...ANALYTICS_CSP.img, ...metaHosts.img] : []),
    ],
    "connect-src": [
      "'self'",
      ...(allowAnalytics ? [...ANALYTICS_CSP.connect, ...metaHosts.connect] : []),
      ...(allowTagDebug ? [...ANALYTICS_DEBUG_HOSTS] : []),
      ...(isDevelopment ? ["ws:", "wss:"] : []),
    ],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    /*
     * Nothing may be framed, unless something specific needs to be.
     *
     * Razorpay's checkout is one such case; a Tag Assistant session is the
     * other, and it is the reason a debugging session times out on this site
     * without it — see `lib/analytics`.
     */
    "frame-src": (() => {
      const framed = [
        ...(allowAnalytics ? ANALYTICS_CSP.frame : []),
        ...(allowTagDebug ? ANALYTICS_DEBUG_HOSTS : []),
        // The office map, on the few pages that embed it and nowhere else.
        ...(allowMap ? ["https://www.google.com"] : []),
      ];
      return framed.length > 0 ? framed : ["'none'"];
    })(),
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "manifest-src": ["'self'"],
    "worker-src": ["'self'", "blob:"],
  };

  const policy = Object.entries(directives)
    .map(([directive, values]) => `${directive} ${values.join(" ")}`)
    .join("; ");

  // Upgrade mixed content only where the site is actually served over TLS.
  return isDevelopment ? policy : `${policy}; upgrade-insecure-requests`;
}

/**
 * The old shop's URL shapes, and whether anything here answers them.
 *
 * A path matching one of these has already failed to match every redirect in
 * `next.config.ts` — those run first — so by the time it reaches this file it
 * is a page of the previous site that nothing on this one replaces.
 *
 * It is answered 410 Gone rather than 404 Not Found, and the difference is not
 * cosmetic: 404 means "not here, ask again some time", and a crawler will keep
 * asking for months. 410 means "this is gone and is not coming back", which is
 * the truth about a product catalogue that was migrated, and search engines
 * drop the URL far faster for it.
 *
 * It is deliberately *not* a rule about anything else. `/products/nonexistent`
 * is a 404, because a product slug that does not resolve is far more likely to
 * be a typo than a page that once existed.
 */
const RETIRED_PREFIXES = [
  // Whatever `legacyRedirects` does not map: a retired product or post with no
  // honest destination. (`/service-page/` and `/blog/categories/` are gone from
  // this list because every URL under them now redirects.)
  // `/product-page/*` and `/post/*` left this list: unmapped ones now redirect
  // to `/products` and `/blog` from `next.config.ts` (Prompt 26).
  // Wix's internal API. There was never a page here to redirect to, and a 410
  // says so once instead of leaving crawlers to retry a 404.
  "/_api/",
];

/*
 * Empty, and kept for the next one.
 *
 * `/shop-1` was here. It is the old shop's listing page, and 410 was the wrong
 * answer for it: a listing whose replacement is `/products` has a replacement,
 * which makes it a redirect. It now has one in `next.config.ts`, which runs
 * before this file — so leaving it here as well would be dead code that reads
 * like a live rule.
 */
const RETIRED_EXACT = new Set<string>([]);

/**
 * On techzoid.ae the UAE landing pages are served at the ordinary address, not under `/ae`.
 * The home page and the four product-family pages that have UAE copy; `/adobe-creative-cloud-teams`
 * has no other version, so it is the same address.
 */
const UAE_LANDING_REWRITES: Record<string, string> = {
  "/": "/ae",
  "/microsoft-365": "/ae/microsoft-365",
  "/autodesk": "/ae/autodesk",
  "/adobe": "/ae/adobe",
  "/autocad": "/ae/autocad",
  "/adobe-creative-cloud-teams": "/ae/adobe-creative-cloud-teams",
};

function isRetired(pathname: string): boolean {
  if (RETIRED_EXACT.has(pathname)) return true;
  return RETIRED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export async function proxy(request: NextRequest) {
  const isDevelopment = process.env.NODE_ENV === "development";
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const { pathname, search } = request.nextUrl;

  /*
   * Before anything else, because a retired URL needs no nonce, no CSP and no
   * session: it needs to stop existing.
   */
  if (isRetired(pathname)) {
    return new NextResponse(
      "This page has been permanently removed. The current catalogue is at /products.",
      {
        status: 410,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          // Not cached at the edge for long: the list above is expected to
          // grow a redirect where a replacement later appears, and a 410 held
          // for a year would outlive the decision behind it.
          "cache-control": "public, max-age=0, s-maxage=3600",
          "x-robots-tag": "noindex",
        },
      },
    );
  }

  /*
   * The UAE site, techzoid.ae, is the same application answering on another host.
   *
   * Decided here, before anything else is worked out, so a page that does not belong to the UAE site never
   * reaches its route, and so one address answers one way:
   *   - www.techzoid.ae goes to techzoid.ae (the reverse proxy does it first; this is the safety net);
   *   - the old /ae addresses go to the same page without the prefix;
   *   - the Indian site's sign-in, account and staff tools go to the Indian site, which is where they live;
   *   - a page that exists only for India (GST, GeM, the Delhi pages, the rupee price lists) is a 404.
   * On the Indian host none of this runs.
   */
  const requestHost = request.headers.get("host");
  const region = regionForHost(requestHost);
  let rewriteTo: string | null = null;
  /*
   * The UAE copy used to be served on the Indian site under /ae. It lives on techzoid.ae now, so every /ae address on
   * the Indian site moves there for good: to the matching page, or to the UAE home page where there is none.
   */
  if (region !== "AE") {
    const uaeAddress = uaeAddressForAePath(pathname);
    if (uaeAddress) return NextResponse.redirect(uaeAddress, 301);
    // The UAE admin exists on techzoid.ae only.
    if (pathname === "/uae-admin" || pathname.startsWith("/uae-admin/")) rewriteTo = "/_not-served-here";
  }
  if (region === "AE") {
    if (bareHost(requestHost) === UAE_WWW) {
      return NextResponse.redirect(`${UAE_ORIGIN}${pathname}${search}`, 301);
    }
    if (pathname === "/ae" || pathname.startsWith("/ae/")) {
      return NextResponse.redirect(`${UAE_ORIGIN}${pathname.slice(3) || "/"}${search}`, 301);
    }
    // The UAE site's own admin: /admin on techzoid.ae is served by the /uae-admin routes, never by the Indian admin.
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      rewriteTo = `/uae-admin${pathname.slice("/admin".length)}`;
    } else if (pathname === "/uae-admin" || pathname.startsWith("/uae-admin/")) {
      rewriteTo = "/_not-served-here";
    } else if (isIndiaToolPath(pathname) && !isUaePanelPath(pathname) && !pathname.startsWith("/account")) {
      return NextResponse.redirect(`${INDIA_ORIGIN}${pathname}${search}`, 307);
    }
    if (rewriteTo) {
      // already decided above
    } else if (isIndiaOnlyPath(pathname)) {
      rewriteTo = "/_not-served-here";
    } else if (UAE_LANDING_REWRITES[pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname]) {
      rewriteTo = UAE_LANDING_REWRITES[pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname] ?? null;
    }
  }

  /*
   * Answered at once, before the catalogue query runs: a listing request with more filter values than a
   * person would ever choose is an automated sweep of combinations, and each one costs a database read.
   */
  if (isFilterFlood(pathname, request.nextUrl.searchParams)) {
    return new NextResponse("Too many filters selected. Narrow the listing from /products.", {
      status: 429,
      headers: { "content-type": "text/plain; charset=utf-8", "retry-after": "3600", "x-robots-tag": "noindex" },
    });
  }

  /*
   * `/products?brand=x` is the brand page's duplicate; send a crawler to the
   * original. See `brandSlugToRedirect` for the conditions.
   */
  const brandSlug = brandSlugToRedirect(pathname, request.nextUrl.searchParams);
  if (
    brandSlug &&
    !isSameSiteNavigation(request.headers, request.headers.get("host")) &&
    (await brandPageExists(brandSlug).catch(() => false))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = `/brands/${brandSlug}`;
    url.search = "";
    return NextResponse.redirect(url, 301);
  }

  /*
   * Analytics widens the policy, so it is decided once and applied to both the
   * header and the page.
   *
   * `lib/analytics` owns the rule — public pages on a real host in production,
   * nowhere else — and the layout asks the same function whether to render the
   * tag. Deciding it in two places is how a page ends up loading a script its
   * own policy forbids.
   */
  const host = requestHost;
  const allowAnalytics = analyticsEnabled({ pathname, host, isDevelopment });

  /*
   * A tag debugging session, which needs two hosts the ordinary policy refuses.
   * Only where analytics runs at all: there is nothing to debug on a page that
   * carries no tag, and the widening should not follow the parameter into the
   * admin panel.
   */
  const allowTagDebug = allowAnalytics && analyticsDebugging(request.nextUrl.searchParams);

  const csp = buildCsp(
    nonce,
    isDevelopment,
    allowAnalytics,
    allowTagDebug,
    MAP_PAGES.includes(pathname),
  );

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  /*
   * The path, for a server component that needs to know it.
   *
   * A layout renders on every route and cannot read the URL; the analytics tag
   * has to stay off the signed-in paths, and this is how it knows which one it
   * is on.
   */
  requestHeaders.set("x-pathname", pathname);
  requestHeaders.set("content-security-policy", csp);

  /**
   * Convenience redirect only. This checks for the presence of a cookie, not
   * its validity, and is NOT an access control - every /admin and /account
   * page and API route independently verifies the session and role on the
   * server. Its only job is to send a signed-out visitor to the sign-in page
   * instead of rendering a redirect one layer deeper.
   */
  const isProtected = pathname.startsWith("/admin") || pathname.startsWith("/account");
  if (isProtected && !request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const response = rewriteTo
    ? NextResponse.rewrite(new URL(`${rewriteTo}${search}`, request.url), { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });

  /**
   * Issue the double-submit CSRF token here rather than in a page, because a
   * Server Component cannot set cookies. The value is deliberately readable by
   * our own scripts (so it can be echoed in the x-csrf-token header); the
   * same-origin policy is what stops a third-party page from reading it.
   */
  if (!request.cookies.has(CSRF_COOKIE)) {
    response.cookies.set(CSRF_COOKIE, randomToken(), {
      httpOnly: false,
      sameSite: "lax",
      secure: !isDevelopment,
      path: "/",
      maxAge: 60 * 60 * 8,
    });
  }

  response.headers.set("content-security-policy", csp);
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  /*
   * The Payment Request API is disabled everywhere, with no exception.
   *
   * It used to be granted on the checkout pages so the gateway's iframe could
   * offer saved cards and Google Pay. There is no iframe now: those options are
   * offered by Stripe on its own domain, under its own policy, where this
   * header has no reach and no say.
   */
  response.headers.set(
    "permissions-policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  );
  response.headers.set("x-dns-prefetch-control", "off");
  response.headers.set("cross-origin-opener-policy", "same-origin");
  if (!isDevelopment) {
    response.headers.set(
      "strict-transport-security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }

  // Never let an intermediary cache a page rendered for a signed-in user.
  if (isProtected) {
    response.headers.set("cache-control", "private, no-store, max-age=0, must-revalidate");
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Everything except Next's static output and common static assets, which
     * do not need a per-request nonce.
     */
    {
      source: "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
