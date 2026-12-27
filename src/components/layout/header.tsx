import { UAE_APEX } from "@/lib/region";
import { isUae } from "@/lib/region-server";
import Link from "next/link";
import { headers } from "next/headers";
import { Logo } from "@/components/layout/logo";
import { MegaMenu } from "@/components/layout/mega-menu";
import { MobileNav } from "@/components/layout/mobile-nav";
import { BasketButton } from "@/components/layout/basket-button";
import { SearchBox } from "@/components/layout/search-box";
import { ButtonLink } from "@/components/ui/button";
import { getNavigation } from "@/lib/queries/navigation";
import { getOpenJobCount } from "@/lib/queries/hr-feed";
import { getSessionUser } from "@/lib/auth/session";
import { getSiteConfig } from "@/lib/site-config";
import { getDisplayCurrency } from "@/lib/display-currency";
import { CurrencySwitcher } from "@/components/layout/currency-switcher";
import { HeaderContactLinks, HeaderContactStrip } from "@/components/contact/product-contact";
import { currencySwitcherApplies, isProductPath, telHref } from "@/lib/product-context";

/**
 * Site header. A Server Component: the session lookup and configuration read
 * happen on the server, and only the interactive pieces (mega menu, mobile
 * drawer, search, basket count) are client components.
 */
export async function Header() {
  const pathname = (await headers()).get("x-pathname");
  // The host named in a WhatsApp message: the UAE site's on the UAE site, otherwise the default.
  const uaeSite = await isUae();
  const siteHost = uaeSite ? UAE_APEX : undefined;
  const [user, config, rawNavigation, display, openJobs] = await Promise.all([
    getSessionUser(),
    Promise.resolve(getSiteConfig()),
    getNavigation(),
    getDisplayCurrency(),
    // Waits at most a second and a half and never throws: no badge, not an error.
    getOpenJobCount(),
  ]);

  // The count rides on the Careers item for this render only. It is not stored,
  // and it is absent when the feed has no jobs or cannot be read.
  const navigation = {
    ...rawNavigation,
    primary: rawNavigation.primary.map((item) =>
      item.href === "/careers" && openJobs > 0 ? { ...item, badge: openJobs } : item,
    ),
  };

  if (uaeSite) {
    return (
      <header className="sticky top-0 z-50 border-b border-line bg-white">
        {/* Utility bar: where we are and how to reach us on the left; the account and the quote on the right. */}
        <div className="hidden bg-[#0a1a33] text-white lg:block">
          <div className="container-page flex h-10 items-center gap-6 text-label">
            <p className="flex items-center gap-2 text-white/90">
              <span aria-hidden="true" className="text-[#fb923c]">●</span>
              Ajman Free Zone, UAE
            </p>
            {telHref(config.phone.sales) ? (
              <a href={telHref(config.phone.sales)!} className="font-semibold text-white hover:underline">
                {config.phone.sales}
              </a>
            ) : null}
            {config.email.sales ? (
              <a href={`mailto:${config.email.sales}`} className="text-white/90 hover:text-white hover:underline">
                {config.email.sales}
              </a>
            ) : null}
            <div className="ml-auto flex h-full items-center gap-6">
              <span className="font-semibold text-white">UAE (AED)</span>
              <Link href="/search" className="inline-flex items-center text-white/90 hover:text-white">
                <span className="sr-only">Search</span>
                <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 3.4 9.83l3.14 3.13a1 1 0 0 0 1.41-1.41l-3.13-3.14A5.5 5.5 0 0 0 9 3.5M5.5 9a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0" clipRule="evenodd" />
                </svg>
              </Link>
              <Link href={user ? "/account" : "/login"} className="text-white/90 hover:text-white hover:underline">
                {user ? `Account (${user.name.split(" ")[0]})` : "Customer Portal"}
              </Link>
              <Link
                href="/enquiry?market=ae"
                className="flex h-full items-center bg-[#c2410c] px-5 font-semibold text-white hover:bg-[#9a3412]"
              >
                Request a Quote &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Main bar: the logo, then the menu on one line. */}
        <div className="container-page">
          <div className="flex h-16 items-center gap-3 lg:h-[4.75rem] lg:gap-6">
            <div className="flex min-w-0 shrink flex-col items-start">
              <Logo name={config.tradingName} className="-ml-[11px] min-w-0 shrink" />
              {config.tagline ? (
                <p className="mt-0.5 hidden text-[13.5px] font-medium leading-none tracking-wide text-ink-600 sm:block">{config.tagline}</p>
              ) : null}
            </div>
            <div className="ml-auto hidden lg:block">
              <MegaMenu nav={navigation.primary} />
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2 lg:hidden">
              <Link
                href="/search"
                className="inline-flex h-10 w-10 items-center justify-center rounded-(--radius-md) border border-line-strong text-graphite-900"
              >
                <span className="sr-only">Search</span>
                <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 3.4 9.83l3.14 3.13a1 1 0 0 0 1.41-1.41l-3.13-3.14A5.5 5.5 0 0 0 9 3.5M5.5 9a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0" clipRule="evenodd" />
                </svg>
              </Link>
              <BasketButton />
              <MobileNav signedIn={Boolean(user)} nav={navigation.primary} utility={navigation.utility} />
            </div>
          </div>
        </div>
        <HeaderContactStrip phone={config.phone.sales} display={config.phone.sales} host={siteHost} />
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      {/* Utility bar: pages on the left, what we are in the middle, how to reach sales on the right. */}
      <div className={`hidden text-white lg:block ${uaeSite ? "bg-[#0a1a33]" : "bg-shop-blue-700"}`}>
        <div className="container-page flex h-9 items-center gap-6 text-label">
          <nav aria-label="Utility">
            <ul className="flex items-center gap-5">
              {navigation.utility.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-white/85 hover:text-white hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="mx-auto hidden items-center gap-2 font-medium text-white xl:flex">
            <span aria-hidden="true" className="text-shop-amber-500">{uaeSite ? "●" : "★"}</span>
            {uaeSite ? "Ajman Free Zone, UAE" : "Microsoft, Adobe, Autodesk & Google Workspace licensing partner"}
          </p>
          <HeaderContactLinks phone={config.phone.sales} display={config.phone.sales} host={siteHost} />
          {!isProductPath(pathname) && (config.phone.sales || config.email.sales) ? (
            <ul className="ml-auto flex items-center gap-5" aria-label="Contact sales">
              {config.email.sales ? (
                <li>
                  <a href={`mailto:${config.email.sales}`} className="text-white/85 hover:text-white hover:underline">
                    {config.email.sales}
                  </a>
                </li>
              ) : null}
              {telHref(config.phone.sales) ? (
                <li>
                  <a href={telHref(config.phone.sales)!} className="font-semibold text-white hover:underline">
                    {config.phone.sales}
                  </a>
                </li>
              ) : null}
            </ul>
          ) : null}
          <Link href={user ? "/account" : "/login"} className="font-semibold text-white hover:underline">
            {user ? `Account (${user.name.split(" ")[0]})` : "Login"}
          </Link>
        </div>
      </div>

      {/* Main bar */}
      <div className="container-page">
        <div className="flex h-16 items-center gap-3 lg:h-[4.5rem] lg:gap-4">
          {/*
            The tagline sits directly under the logo, on its left edge. The logo
            file carries about 11px of empty space on its left, which the
            negative margin takes back; the tagline has none, so the two start
            on the same line.
          */}
          <div className="flex min-w-0 shrink flex-col items-start">
            <Logo name={config.tradingName} className="-ml-[11px] min-w-0 shrink" />
            {config.tagline ? (
              <p className="mt-0.5 hidden text-[13.5px] font-medium leading-none tracking-wide text-ink-600 sm:block">
                {config.tagline}
              </p>
            ) : null}
          </div>

          <div className="ml-auto hidden max-w-xl flex-1 lg:block xl:max-w-2xl">
            <SearchBox
              label="Search the site"
              placeholder="Search software, SKU or solution"
            />
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
            {/*
              * Beside the basket rather than in the utility bar, which is
              * hidden below `lg`. A visitor reading in dirhams on a phone needs
              * this at least as much as one on a desktop.
              */}
            {currencySwitcherApplies(pathname) && !uaeSite ? (
              <div>
                <CurrencySwitcher current={display.currency} options={display.options} />
              </div>
            ) : null}
            <Link
              href="/search"
              className="inline-flex h-10 w-10 items-center justify-center rounded-(--radius-md) border border-line-strong text-graphite-900 lg:hidden"
            >
              <span className="sr-only">Search</span>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 1 0 3.4 9.83l3.14 3.13a1 1 0 0 0 1.41-1.41l-3.13-3.14A5.5 5.5 0 0 0 9 3.5M5.5 9a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0"
                  clipRule="evenodd"
                />
              </svg>
            </Link>

            <Link
              href={user ? "/account" : "/login"}
              className="hidden h-10 w-10 items-center justify-center rounded-(--radius-md) border border-line-strong text-graphite-900 hover:border-graphite-400 hover:bg-graphite-50 sm:inline-flex lg:hidden xl:inline-flex"
            >
              <span className="sr-only">{user ? "My account" : "Sign in"}</span>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3.5 16.5a6.5 6.5 0 0 1 13 0 .5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5" />
              </svg>
            </Link>

            <BasketButton />

            {/* Wrapped rather than given a `hidden md:inline-flex` class: the
                button's own base `inline-flex` would win over `hidden`, since
                Tailwind orders utilities by stylesheet position. */}
            <div className="hidden md:block">
              <ButtonLink href="/enquiry" size="sm">
                {uaeSite ? "Request a Quote" : "Get Enterprise Quote"}
              </ButtonLink>
            </div>

            <MobileNav signedIn={Boolean(user)} nav={navigation.primary} utility={navigation.utility} />
          </div>
        </div>
      </div>

      {/* Call and WhatsApp on a phone, product pages only. */}
      <HeaderContactStrip phone={config.phone.sales} display={config.phone.sales} host={siteHost} />

      {/* Primary navigation */}
      <div className="hidden border-t border-line lg:block">
        <div className="container-page">
          <MegaMenu nav={navigation.primary} />
        </div>
      </div>
    </header>
  );
}
