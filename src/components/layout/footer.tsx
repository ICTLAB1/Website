import { INDIA_ORIGIN, UAE_APEX, UAE_ORIGIN } from "@/lib/region";
import { isUae } from "@/lib/region-server";
import { MobileContactBar } from "@/components/contact/product-contact";
import { headers } from "next/headers";
import Link from "next/link";

import { facetRel } from "@/lib/crawl-rules";
import { Logo } from "@/components/layout/logo";
import { getNavigation } from "@/lib/queries/navigation";
import { publishedClientLogos } from "@/lib/queries/client-logos";
import { safeClientLogo } from "@/lib/client-logo";
import { getSiteConfig } from "@/lib/site-config";
import { socialLinks } from "@/lib/social";
import { CertificationStrip } from "@/components/layout/certification-strip";
import { isInternationalPath } from "@/lib/international-path";
import { QuickCallbackForm } from "@/components/enquiry/quick-callback-form";
import { GoogleRatingBadge } from "@/components/trust/google-rating-badge";
import { googleReviewHref } from "@/lib/office-map";

export async function Footer() {
  const config = await getSiteConfig();
  const uaeSite = await isUae();
  const siteHost = uaeSite ? UAE_APEX : undefined;
  const social = socialLinks(config.profileUrls);
  const navigation = await getNavigation();
  // /clients exists only while a customer logo is published; until then its link is left out.
  const hasClientLogos = (await publishedClientLogos()).some((logo) => safeClientLogo(logo.logoUrl));
  const year = new Date().getFullYear();
  /*
   * The international page names no Indian tax registration anywhere on it, and
   * the footer is part of the page. The GSTIN is the Indian company's, printed under
   * its address for Indian buyers; a buyer in another country has no use for it.
   */
  const international = isInternationalPath((await headers()).get("x-pathname"));
  const primaryRegistrations = international
    ? config.primaryRegistrations.filter((entry) => !/gst|gem/i.test(entry.label))
    : config.primaryRegistrations;

  return (
    <>
    <footer className="mt-20 bg-shop-blue-700 text-white/90">
      {/* A call to get in touch, above the columns, as a shop footer has. */}
      <div className="bg-shop-blue-600">
        <div className="container-page flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-label font-semibold uppercase tracking-[0.14em] text-white/80">Genuine software, quoted in minutes</p>
            <p className="mt-1 text-[1.4rem] font-bold leading-snug text-white sm:text-[1.75rem]">Empowering companies to digitally transform.</p>
          </div>
          <Link href="/contact" className="inline-flex h-12 shrink-0 items-center justify-center rounded-(--radius-md) bg-white px-8 text-[16.5px] font-semibold text-shop-blue-700 hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Contact us
          </Link>
        </div>
        {/* A name, a mobile number and the product, for the visitor who wants a price without filling in a form. India only. */}
        {uaeSite || international ? null : (
          <div className="container-page pb-8">
            <div className="rounded-(--radius-lg) bg-white p-5 text-ink-900 sm:p-6">
              <h2 className="text-[1.15rem] font-bold text-graphite-900">Want a price quickly?</h2>
              <p className="mb-4 mt-1 text-meta text-ink-600">Give us your name, mobile number and the product. We reply on WhatsApp or call you back.</p>
              <QuickCallbackForm layout="row" />
            </div>
          </div>
        )}
      </div>
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))]">
          <div className="max-w-sm">
            <Logo name={config.tradingName} onDark withStrapline className="h-auto" />
            <p className="mt-5 text-meta leading-relaxed text-white/80">
              {uaeSite
                ? "Enterprise software licensing, cloud and IT solutions for businesses in the UAE and the GCC, from the software publishers below, on one quotation."
                : "Enterprise software licensing, IT hardware, cloud and IT solutions. Software publishers and hardware manufacturers consolidated into a single procurement relationship."}
            </p>

            <dl className="mt-6 space-y-2 text-meta">
              {config.phone.sales ? (
                <div className="flex gap-2">
                  <dt className="text-white/70">Sales</dt>
                  <dd>
                    <a href={`tel:${config.phone.sales.replace(/\s/g, "")}`} className="hover:text-white hover:underline">
                      {config.phone.sales}
                    </a>
                  </dd>
                </div>
              ) : null}
              {config.email.sales ? (
                <div className="flex gap-2">
                  <dt className="text-white/70">Email</dt>
                  <dd>
                    <a href={`mailto:${config.email.sales}`} className="hover:text-white hover:underline">
                      {config.email.sales}
                    </a>
                  </dd>
                </div>
              ) : null}
              {/*
                Two offices, told apart by the only thing that distinguishes
                them to a reader: which country's registrations they hold.

                The GSTIN and CIN used to sit as their own rows at the bottom of
                this list, below the UAE address and level with it, which read
                as if they covered the whole business. They are registrations of
                the Indian company. Under the Indian address is where they say
                that without anyone having to know it already.
              */}
              {config.formattedAddress ? (
                <div className="flex gap-2">
                  {/* Named by country only once there is a second office. */}
                  <dt className="shrink-0 text-white/70">
                    {config.secondaryEntity ? "India" : "Office"}
                  </dt>
                  <dd className="text-white/80">
                    {config.formattedAddress}
                    {primaryRegistrations.length > 0 ? (
                      <span className="mt-1 block font-mono text-label text-white/70">
                        {primaryRegistrations
                          .map((entry) => `${entry.label} ${entry.value}`)
                          .join(" · ")}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ) : null}
              {config.secondaryEntity ? (
                <div className="flex gap-2">
                  <dt className="shrink-0 text-white/70">UAE</dt>
                  <dd className="text-white/80">
                    <span className="whitespace-pre-line">{config.secondaryEntity.address}</span>
                    {config.secondaryEntity.phone ? (
                      <>
                        {" "}
                        <a
                          href={`tel:${config.secondaryEntity.phone.replace(/[^+\d]/g, "")}`}
                          className="whitespace-nowrap hover:text-white hover:underline"
                        >
                          {config.secondaryEntity.phone}
                        </a>
                      </>
                    ) : null}
                    {/*
                      The branch's registrations, on their own line under the
                      address, in the same treatment as the Indian ones above. A
                      free-zone licence number and a TRN are what a customer's
                      finance team checks a foreign supplier against, and they
                      are of as little use as a GSTIN without a label to say what
                      they are — so each prints only when both halves are set.
                    */}
                    {config.secondaryEntity.registrations.length > 0 ? (
                      <span className="mt-1 block font-mono text-label text-white/70">
                        {config.secondaryEntity.registrations
                          .map((entry) => `${entry.label} ${entry.value}`)
                          .join(" · ")}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ) : null}
            </dl>

            {/* Our Google rating (hidden until entered in Settings) and the link to leave a review. India site only. */}
            {uaeSite || international ? null : (
              <div className="mt-6 space-y-1">
                <GoogleRatingBadge onDark />
                <p>
                  <a href={googleReviewHref()} target="_blank" rel="noopener noreferrer" className="text-meta text-white/90 underline underline-offset-2 hover:text-white">
                    Review us on Google
                  </a>
                </p>
                <p>
                  <Link href="/genuine-licences" className="text-meta text-white/90 underline underline-offset-2 hover:text-white">
                    How to confirm your licence is genuine
                  </Link>
                </p>
              </div>
            )}

            {/*
              The profiles, finally visible.

              These have been in the settings for weeks and reached only the
              `sameAs` in the structured data — a claim to a search engine that
              those pages and this site are one business, published while no
              visitor was ever shown a link. Named rather than drawn: there is
              no licensed artwork for these marks here, and a logo reproduced
              from memory is a brand's mark slightly wrong on a company's own
              website.

              Only the recognised networks. The same setting holds a GeM seller
              profile and a directory listing on other deployments, and neither
              belongs under "Follow".
            */}
            {social.length > 0 ? (
              <div className="mt-6">
                <h2 className="text-label font-semibold uppercase tracking-[0.12em] text-white">
                  Follow
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {social.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.href}
                        target="_blank"
                        /*
                          `noopener` because the new tab would otherwise get a
                          handle on this one; `noreferrer` because where a
                          visitor came from is nobody else's business.
                        */
                        rel="me noopener noreferrer"
                        className="inline-flex h-8 items-center rounded-(--radius-md) border border-white/30 px-3 text-meta text-white/90 transition-colors hover:border-white/70 hover:text-white"
                      >
                        {link.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/*
              A contact detail that is not configured renders as nothing at all.
              There used to be a warning panel here naming the environment
              variables still to be set, which told every visitor the site was
              half-built. That is an operator's concern: /admin reports it.
            */}
          </div>

          {navigation.footer.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h2 className="text-label font-semibold uppercase tracking-[0.12em] text-white">
                {column.heading}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {column.links.filter((link) => link.href !== "/clients" || hasClientLogos).map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} rel={facetRel(link.href)} className="text-meta text-white/80 hover:text-white hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/*
        Above the small print, below the link columns: seen on every page.

        The partner badges used to sit here too, on white plates, because they
        are issued as artwork on a light ground and a charcoal footer leaves no
        other lawful way to show one. They are in the white band under the
        navigation now, where they need no plate — see `layout/trust-bar`. The
        certificate numbers stay here, where a reader who wants to verify one
        has gone looking for exactly that.
      */}
      <CertificationStrip />

      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-3 py-5 text-label text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p>
              &copy; {year} {uaeSite ? "TechZoid Technologies" : config.entityName}. All rights reserved.
            </p>
            <p className="mt-2 flex items-center gap-1 text-white/80">
              <span>Region:</span>
              {uaeSite ? (
                <>
                  <a href={INDIA_ORIGIN} hrefLang="en-IN" lang="en-IN" className="inline-flex min-h-11 items-center px-2 underline underline-offset-2 hover:text-white">
                    India
                  </a>
                  <span aria-hidden="true">|</span>
                  <Link href="/" hrefLang="en-AE" lang="en-AE" className="inline-flex min-h-11 items-center px-2 underline underline-offset-2 hover:text-white">
                    UAE
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/" hrefLang="en-IN" lang="en-IN" className="inline-flex min-h-11 items-center px-2 underline underline-offset-2 hover:text-white">
                    India
                  </Link>
                  <span aria-hidden="true">|</span>
                  <Link href={UAE_ORIGIN} hrefLang="en-AE" lang="en-AE" className="inline-flex min-h-11 items-center px-2 underline underline-offset-2 hover:text-white">
                    UAE
                  </Link>
                  <span aria-hidden="true">|</span>
                  <Link href="/global" hrefLang="en" lang="en" className="inline-flex min-h-11 items-center px-2 underline underline-offset-2 hover:text-white">
                    Global
                  </Link>
                </>
              )}
            </p>
          </div>
          {/*
            One trademark notice, in the footer, on every page.

            It used to be here AND written into a homepage section, in two
            different wordings — which is how a reader ends up comparing them
            and a lawyer ends up asking which one is the company's position. The
            duplicate is gone; this is the position.

            The second sentence is the one the legal review asked for. Naming a
            reselling relationship is accurate and worth saying; leaving a
            reader to infer what kind of relationship it is, next to sixty
            manufacturers' marks, is what it exists to prevent.
          */}
          <p className="max-w-2xl text-white/80">
            Third-party product names, logos and trademarks are the property of their
            respective owners and are used here only to identify the software{uaeSite ? "" : " and hardware"} supplied. Where we describe a partner relationship, that
            relationship is a reselling or programme relationship and does not make us
            an agent of that company.
          </p>
        </div>
      </div>
    </footer>
    {/* Call / WhatsApp at the foot of a phone's screen, on product pages only. */}
    <MobileContactBar phone={config.phone.sales} host={siteHost} />
    </>
  );
}
