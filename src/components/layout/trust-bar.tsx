import { badgeSize, smallBadge } from "@/lib/badge-size";
import Image from "next/image";

import "server-only";

import Link from "next/link";

import { certificationLogo, certificationSealAlt, registrationMark } from "@/lib/certification-logo";
import { currentCertifications } from "@/lib/queries/certifications";
import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { getSiteConfig } from "@/lib/site-config";
import { CountryFlag } from "@/components/marketing/country-flag";
import { certificationBadgeLabel } from "@/lib/certification-label";
import { glyph } from "@/lib/glyphs";
import { regionForRender } from "@/lib/region-server";

/**
 * Certifications and partner badges, in one band under the navigation.
 *
 * ## Why the badges moved here from the footer
 *
 * A publisher's badge is issued as finished artwork on a light ground, and the
 * programme agreements behind them prohibit reversing one out, tinting it or
 * putting it on a colour it was not drawn for. In a charcoal footer the only
 * lawful way to show one is to sit it on a white plate — which is what this
 * used to do, and it looked like two stickers taped to the bottom of the page.
 *
 * The band under the header is white, so the plates are gone: the Microsoft
 * badge has a transparent ground and disappears into the page, and the Adobe
 * badge keeps the light grey chip that is part of its own artwork. Neither is
 * altered, which is the constraint, and neither is boxed, which was the
 * problem.
 *
 * It is also simply the better place for them. A buyer weighing up an unfamiliar
 * supplier does it in the first few seconds; evidence at the bottom of the page
 * is evidence most readers never reach.
 *
 * ## Why they are still labelled separately
 *
 * A certification is an independent body's statement about how this company
 * works. A partner badge is a publisher's statement about its relationship with
 * it. A buyer weighs those differently, so they share a band but not a heading
 * — the point of putting them together is economy of space, not blurring them
 * into one undifferentiated row of logos.
 *
 * ## The two countries
 *
 * A buyer in the Gulf reading an Indian address has to guess whether this
 * company can invoice them at all, and until now the answer was in the footer.
 * Two words at the end of this band answer it where the question gets asked,
 * and link to the page carrying both addresses in full.
 *
 * Two words is the whole design. A banner reading "Now in the UAE" would be a
 * claim about reach; "India · UAE" states where the offices are and stops,
 * which is the fact — and stays quiet enough to sit under the navigation on
 * every route without turning into furniture nobody reads.
 *
 * It renders only when a second office is actually configured. On a business
 * trading from one country the band goes back to what it was, rather than
 * announcing a single location as though it were a network.
 */

/**
 * `only` narrows the band to the evidence a particular page names. The international landing
 * page shows the Microsoft and Adobe badges and ISO 27001, and none of the Indian registrations
 * or the "Offices" link; every other page shows the whole band.
 */
export async function TrustBar({
  only,
}: {
  only?: { badges: readonly string[]; standards: readonly RegExp[] };
} = {}) {
  const [allCertifications, allBadges, config] = await Promise.all([
    currentCertifications(),
    currentPartnerBadges(),
    getSiteConfig(),
  ]);

  const badges = only ? allBadges.filter((badge) => only.badges.includes(badge.slug)) : allBadges;
  const certifications = only
    ? allCertifications.filter((certification) => only.standards.some((pattern) => pattern.test(certification.standard)))
    : allCertifications;
  const onUae = regionForRender() === "AE";
  const offices = !only && config.secondaryEntity ? ["India", "UAE"] : [];

  if (certifications.length === 0 && badges.length === 0 && offices.length === 0) return null;

  return (
    /*
     * A landmark, not a bare div.
     *
     * This band sits between the header and `<main>`, which leaves it outside
     * every landmark on the page — content a screen reader user navigating by
     * region skips over entirely, and an axe-core "region" violation on every
     * page of the site.
     *
     * A named `section` rather than an `aside`. Both satisfy the rule, but
     * `aside` is the complementary role, and pages here already use it for
     * their own sidebars — a second one site-wide makes "the complementary
     * landmark" ambiguous on every page that has a summary panel.
     */
    <section
      aria-label="Certifications, partner programmes and offices"
      className="border-b border-line bg-white"
    >
      <div className="container-page flex flex-nowrap items-center justify-start gap-x-5 overflow-x-auto py-1.5 [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:gap-x-10 sm:gap-y-3 sm:overflow-visible sm:py-3 lg:justify-between [&::-webkit-scrollbar]:hidden">
        {/*
          Badges first, and first in the source too.

          They are the half a reader recognises without reading — two marks they
          already know, against three standards numbers they have to parse. Put
          second they also wrapped to their own line at 1440px and sat orphaned
          under the certifications, which read as an afterthought.
        */}
        {badges.length > 0 ? (
          <ul className="flex shrink-0 flex-nowrap items-center justify-center gap-x-4 sm:flex-wrap sm:gap-x-7 sm:gap-y-3">
            {badges.map((brand) => (
              <li key={brand.slug} className="flex items-center">
                {/*
                  No plate, no padding, no rounded corner and no background.
                  The band is already white, which is the ground these badges
                  are drawn for, so anything added here would be a box around
                  artwork that does not need one.

                  Sized by height with `w-auto`, so a badge of any aspect ratio
                  keeps its proportions — the Microsoft mark is nearly four
                  times as wide as it is tall and the Adobe one is half that.
                  Large enough that the words inside the artwork can be read,
                  which is the whole point of showing the badge rather than
                  writing the designation out.
                */}
                {/*
                  Eager, and that is a layout fix rather than a speed one.

                  These sit directly under the header, so they are above the
                  fold on every page and were never a candidate for lazy
                  loading — but the cost was not a late image, it was a moved
                  page. The badges are the only artwork in this band with no
                  intrinsic size declared: a publisher's badge is whatever
                  shape the publisher drew it, the width comes from the file,
                  and `w-auto` before the file arrives is zero. The row fitted
                  on one line while they were empty and wrapped the moment
                  they loaded, which pushed the hero down thirty pixels and
                  was the entire cumulative layout shift on the homepage —
                  0.68 against a budget of 0.1.

                  Loading them with the document rather than on approach means
                  the width is known before first paint, so the row wraps once
                  and stays wrapped. `fetchPriority` is what stops the browser
                  queueing two above-the-fold images behind everything else it
                  found first.
                */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={onUae ? smallBadge(brand.badge) : brand.badge}
                  alt={`${brand.name} ${brand.label}`}
                  className="h-6 w-auto object-contain sm:h-10"
                  {...badgeSize(onUae ? smallBadge(brand.badge) : brand.badge)}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
              </li>
            ))}
          </ul>
        ) : null}

        {certifications.length > 0 ? (
          /*
            The seals, where a seal exists, and the standard in type where one
            does not.

            An earlier version set all three in type instead. That was the right
            answer for the artwork it had — wide framed ticks that, at any height
            letting their numbers be read, were the largest thing in the band and
            read as three more logos beside the two publisher badges. These are
            round seals of a common diameter: they read as certification marks
            rather than as logos, and they sit quietly at the same height as the
            badges beside them.

            The standard still follows in type. The seal carries the number for
            9001 and 20000-1 but not for 27001, and a reader should not have to
            know which is which to learn what this company is certified against.
          */
          <ul className="flex shrink-0 flex-nowrap items-center justify-center gap-x-4 sm:flex-wrap sm:gap-x-6 sm:gap-y-3">
            {certifications.map((certification) => {
              const seal = certificationLogo(certification.standard);
              const mark = seal ? null : registrationMark(certification.standard);
              return (
                <li key={certification.id} className="flex items-center gap-1.5 whitespace-nowrap sm:gap-2">
                  {seal ? (
                    /*
                      No plate and no border: the band is white, which is the
                      ground these are drawn for. Square, so `h-9 w-9` states
                      both dimensions and the browser reserves the space before
                      the file arrives.
                    */
/*
                      Optimised on delivery, not resized on disk.

                      These are 420-pixel seals rendering in a 36-pixel box:
                      ISO 27001 is 40 KB, 20000-1 is 37 KB and 9001 is 34 KB,
                      which was 111 KB of certification artwork on every page
                      of the site. Measured 7 November 2026.

                      The files stay as they are. `lib/pdf/assets.ts` reads
                      them off disk at full resolution to embed in quotation
                      PDFs, where 420 pixels is right and 36 would print as a
                      smudge — so the master has to stay big and only the
                      delivered copy should be small.

                      Safe to optimise here, where the publisher badges above
                      are not: a seal is square by definition, the file set is
                      fixed in `lib/certification-logo.ts`, and the dimensions
                      were already stated. `sizes` describes the box so the
                      generated srcset stops at what is asked for.
                    */
                    <Image
                      src={seal}
                      alt={certificationSealAlt(certification.standard)}
                      className="h-6 w-6 object-contain sm:h-10 sm:w-10"
                      width={420}
                      height={420}
                      sizes="80px"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : mark ? (
                    // The official government marks, supplied by the business; not square, so sized by height.
                    <Image
                      src={mark.src}
                      alt={mark.alt}
                      className="h-6 w-auto object-contain sm:h-10"
                      width={mark.width}
                      height={mark.height}
                      sizes="160px"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    /*
                      Any other registration has no artwork on file. Udyam Registration and Startup India are government
                      registrations, not certification-body artwork — nobody
                      supplied a seal for these because there isn't one to
                      supply. Left with nothing at all, their text sat flush
                      against the left edge of its own box while every other
                      item's text started a seal's width in, which is what
                      actually read as misaligned: four items with a leading
                      icon and two without, in the same row.

                      A plain line-drawn shield fills the same h-9 w-9 box
                      the seals use, restoring the row's rhythm, and is
                      deliberately unlike the photographic ISO seals beside
                      it — a generic glyph, not artwork standing in for an
                      official mark neither body issued.
                    */
                    <span
                      aria-hidden="true"
                      className="hidden h-9 w-9 items-center justify-center text-graphite-400 sm:flex sm:h-10 sm:w-10"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d={glyph("shield")} />
                      </svg>
                    </span>
                  )}
                  <span className="text-[12px] font-semibold text-graphite-900 sm:text-label">
                    {certificationBadgeLabel(certification)}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}

        {/*
          Last in the band, which at the wide breakpoint puts it at the right
          edge — read after the evidence, not in front of it. A link, because
          the useful form of this fact is the two addresses on /contact, and a
          reader who wants it should not have to go hunting in the footer.
        */}
        {offices.length > 0 ? (
          <Link
            href="/contact"
            /*
              `min-h-6` for WCAG 2.2 target size (2.5.8). The label text sets a
              line box under 24px, so the anchor — the whole of which is the
              target — was 20px tall at every breakpoint. `items-center` was
              already here and does the centring; this only gives it the height
              to centre within, so nothing moves visually on a band that is
              taller than this anyway.
            */
            className="flex min-h-6 shrink-0 items-center gap-2 whitespace-nowrap text-label text-ink-500 transition-colors hover:text-graphite-900"
          >
            <span>Offices</span>
            {offices.map((office, index) => (
              <span key={office} className="flex items-center gap-1.5 font-semibold text-graphite-900">
                {index > 0 ? <span aria-hidden="true" className="font-normal text-ink-400">·</span> : null}
                <CountryFlag country={office === "UAE" ? "UAE" : "India"} />
                {office}
              </span>
            ))}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
