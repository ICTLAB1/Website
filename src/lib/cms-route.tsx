import Link from "next/link";
import { RelatedGuides } from "@/components/marketing/related-guides";
import { hreflangFor } from "@/lib/hreflang";
import { ConsentBanner } from "@/components/analytics/consent-banner";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { BlockRenderer } from "@/components/blocks";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { photoForPath } from "@/lib/page-photos";
import { LandingEnquiry } from "@/components/enquiry/landing-enquiry";
import { M365PlanPicker } from "@/components/marketing/pickers";
import { leadPageFor } from "@/lib/lead-pages";
import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { PartnerShowcase } from "@/components/marketing/partner-showcase";
import { WhyUsBand } from "@/components/marketing/why-us-band";
import { HubIndex } from "@/components/marketing/hub-index";
import { AnswerBlock } from "@/components/marketing/answer-block";
import { BrandShelf } from "@/components/marketing/brand-shelf";
import { DocumentDates } from "@/components/marketing/document-dates";
import { getPage } from "@/lib/queries/pages";
import { resolveBlocks } from "@/lib/blocks/resolve";
import { absoluteUrl, buildMetadata } from "@/lib/seo";
import { M365PlansLink } from "@/components/marketing/m365-plans-link";
import { RESELLER_PAGE_FOR } from "@/lib/content/reseller-india";

/** The UAE page that counterparts an India hub, so each is linked in both directions. */
const UAE_COUNTERPART: Record<string, { href: string; label: string }> = {
  "microsoft-365": { href: "/ae/microsoft-365", label: "See Microsoft 365 for the UAE" },
  adobe: { href: "/ae/adobe", label: "See Adobe for the UAE" },
  autodesk: { href: "/ae/autodesk", label: "See Autodesk for the UAE" },
};

/**
 * Renders a CMS page at a fixed route.
 *
 * The catch-all `[...slug]` route handles everything the database knows about,
 * but a handful of paths — the home page especially — keep a dedicated route
 * file so they can be reasoned about, linked from `generateStaticParams`, and
 * given route-specific behaviour later. Both paths render through exactly the
 * same block pipeline, so there is one renderer, not two.
 */

/**
 * Metadata for a fixed route backed by a CMS page.
 *
 * When the page is missing, `CmsPage` renders a 404 — so the metadata says so
 * too, rather than describing a page the visitor will not see. Titles and
 * descriptions come from the record, which is what makes editing a page in the
 * admin panel update its SEO without a deploy.
 */
export async function cmsMetadata(
  slug: string,
  path: string,
): Promise<Metadata> {
  const page = await getPage(slug);

  if (!page) {
    return buildMetadata({
      title: "Page not found",
      description: "This page is no longer available.",
      path,
      noIndex: true,
    });
  }

  const metadata = buildMetadata({
    title: page.title,
    description: page.description,
    path,
    keywords: page.keywords,
    languages: hreflangFor(path),
  });
  // A landing page and a product page that answer the same search: the product page is the main one.
  const main = MAIN_PAGE_FOR[slug];
  return main ? { ...metadata, alternates: { ...metadata.alternates, canonical: absoluteUrl(main.href) } } : metadata;
}

/**
 * Pages whose main page for the same search is a product page.
 *
 * `/microsoft-365/business-standard` and the Business Standard product page both answer "Microsoft 365
 * Business Standard". Search Console (last three months) has the product page at about position 28 for it
 * and the landing page at about 46, so the product page is the one to keep ranking: the landing page's
 * canonical points to it, and the landing page opens with a link to it. The landing page stays at its address.
 */
export const MAIN_PAGE_FOR: Record<string, { href: string; label: string }> = {
  "microsoft-365/business-standard": {
    href: "/products/microsoft-365-business-standard",
    label: "Microsoft 365 Business Standard price in India",
  },
  "microsoft-365/business-premium": {
    href: "/products/microsoft-365-business-premium",
    label: "Microsoft 365 Business Premium price in India",
  },
};

/**
 * Which CMS pages end with the enquiry form.
 *
 * The ones that sell something: every page attached to a brand (the hubs and
 * the product landing pages), the pricing pages, the city pages and the
 * licensing guides. Not the policies, the about page or the resource centre —
 * a quotation form under the refund policy is noise.
 */
const QUOTE_PAGE =
  /^(get-a-quote\/|software-licensing-company-|gem-software-supplier$|microsoft-csp$|microsoft-licensing$|enterprise$|solutions(\/|$))/;

function endsWithQuoteForm(page: {
  slug: string;
  brandSlug: string | null;
}): boolean {
  return page.brandSlug !== null || QUOTE_PAGE.test(page.slug);
}

/**
 * The brand a page is about when the page record does not say: the publisher
 * hubs and licensing guides are named for the publisher, not attached to it.
 */
function brandOfSlug(slug: string): string | null {
  if (/^(microsoft|windows-server|sql-server)(-|\/|$)/.test(slug))
    return "microsoft";
  if (/^adobe(-|\/|$)/.test(slug)) return "adobe";
  return null;
}

export async function CmsPage({ slug }: { slug: string }) {
  const page = await getPage(slug);

  // A fixed route whose page has been unpublished or deleted 404s rather than
  // rendering an empty shell.
  if (!page) notFound();

  const resolved = await resolveBlocks(page.blocks, {
    brandSlug: page.brandSlug,
    faqTopic: page.faqTopic,
  });

  // A page about a brand that holds a current, published programme designation shows its badge.
  const badgeBrand = page.brandSlug ?? brandOfSlug(slug);
  const partnerBadge = badgeBrand
    ? (await currentPartnerBadges()).find((badge) => badge.slug === badgeBrand)
    : undefined;

  // These pages open with the enquiry form instead of ending with it.
  const opensWithForm = leadPageFor(slug) !== null;

  return (
    <>
      {page.breadcrumb.length > 0 ? (
        <div className="container-page">
          <Breadcrumb items={page.breadcrumb} />
        </div>
      ) : null}
      {MAIN_PAGE_FOR[slug] ? (
        <div className="container-page">
          <p className="rounded-(--radius-md) border border-line bg-surface-muted px-4 py-3 text-[16.5px] text-ink-700">
            Looking for the price? See{" "}
            <Link href={MAIN_PAGE_FOR[slug]!.href} className="font-medium text-accent-700 underline underline-offset-2">
              {MAIN_PAGE_FOR[slug]!.label}
            </Link>
            , with the plan&apos;s cost per user, what it includes and how to buy.
          </p>
        </div>
      ) : null}
      <BlockRenderer
        blocks={page.blocks}
        resolved={resolved}
        heroImage={photoForPath(`/${slug}`) ?? undefined}
        heroBadge={
          partnerBadge
            ? {
                src: partnerBadge.badge,
                alt: `${partnerBadge.name} ${partnerBadge.label}`,
                href: `/brands/${partnerBadge.slug}`,
              }
            : undefined
        }
        afterHero={
          <>
            <DocumentDates page={page} />
            <AnswerBlock path={`/${slug}`} />
            <BrandShelf slug={slug} />
            {slug === "microsoft-365" ? <M365PlanPicker /> : null}
            {opensWithForm ? <LandingEnquiry slug={slug} /> : null}
          </>
        }
      />

      {/* The company pages that say who the business is and what it is accredited for. */}
      {["about", "enterprise", "microsoft", "adobe", "autodesk"].includes(slug) ? <PartnerShowcase /> : null}

      {/* The reasons to work with us and a number to call, under the company and solution pages. */}
      {["about", "enterprise"].includes(slug) || slug.startsWith("solutions/") ? <WhyUsBand /> : null}

      {/* The three hubs link every product under them and the articles about the same subject. */}
      <HubIndex slug={slug} />
      {["microsoft", "microsoft-365", "microsoft-csp"].includes(slug) ? (
        <section className="container-page border-t border-line py-8">
          <M365PlansLink />
        </section>
      ) : null}
      {RESELLER_PAGE_FOR[slug] ? (
        <section className="container-page border-t border-line py-8">
          <p className="text-[16.5px] text-ink-600">
            Buying for an office anywhere in India?{" "}
            <Link href={RESELLER_PAGE_FOR[slug]!.href} className="text-accent-700 underline underline-offset-2 hover:text-accent-800">
              {RESELLER_PAGE_FOR[slug]!.label}
            </Link>
            .
          </p>
        </section>
      ) : null}
      <RelatedGuides path={`/${slug}`} />
      {UAE_COUNTERPART[slug] ? (
        <section className="container-page border-t border-line py-8">
          <p className="text-[16.5px] text-ink-600">
            Buying for a UAE office?{" "}
            <Link href={UAE_COUNTERPART[slug]!.href} className="text-accent-700 underline underline-offset-2 hover:text-accent-800">
              {UAE_COUNTERPART[slug]!.label}
            </Link>
            .
          </p>
        </section>
      ) : null}

      {/*
        The consent control belongs on the cookie policy and nowhere else.

        Named here rather than made into a block type, because it is not
        content: an administrator cannot meaningfully choose to leave it off —
        a site that asks for consent has to offer a way to withdraw it, and a
        block that could be deleted from the page would make that promise
        removable by accident.

        The page still says everything about it in editable copy; this is only
        the pair of buttons that copy refers to.
      */}
      {/* Not on a page that already opened with the form: two copies would share an id and a purpose. */}
      {endsWithQuoteForm(page) && !opensWithForm ? (
        <QuickEnquiry source="landing_page" />
      ) : null}

      {slug === "cookie-policy" ? (
        <section className="container-page pb-14 lg:pb-18">
          <h2 className="mb-3 text-section">Your answer</h2>
          <ConsentBanner mode="manage" />
        </section>
      ) : null}
    </>
  );
}
