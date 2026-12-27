import { badgeSize } from "@/lib/badge-size";
import { ProductBanners } from "@/components/home/product-banners";
import { ProductShelves } from "@/components/home/product-shelves";
import { getLiveBrandSlugs } from "@/lib/queries/live-brands";
import Image from "next/image";
import Link from "next/link";

import { PHOTOS, photoForPath, type SitePhoto } from "@/lib/page-photos";
import { getHomeData } from "@/lib/queries/home";
import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { SearchBox } from "@/components/layout/search-box";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { brandPagePath } from "@/lib/brand-hubs";

/**
 * The home page body.
 *
 * Laid out as a run of short bands, each with a heading on the left and its
 * content on the right on wide screens, stacking on small ones. Every figure,
 * service, certification, brand mark and article is read from the database;
 * the copy that is fixed here is the copy that was already on the page.
 * Photographs are licensed stock and say so in their alt text.
 */

const arrow = (
  <svg
    aria-hidden="true"
    viewBox="0 0 20 20"
    className="h-4 w-4 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 10h12M11 5l5 5-5 5" />
  </svg>
);

function Tick() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="mt-0.5 h-4 w-4 shrink-0 text-career-orange"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  );
}

function Band({
  id,
  title,
  intro,
  children,
  className,
}: {
  id: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={cn("py-8 lg:py-10", className)}>
      <div className="container-page grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
        <Reveal>
          <h2
            id={id}
            className="text-[1.6rem] font-bold leading-tight text-graphite-900 lg:text-[1.75rem]"
          >
            {title}
          </h2>
          <span
            aria-hidden="true"
            className="mt-3 block h-[3px] w-12 bg-career-orange"
          />
          {intro ? (
            <p className="mt-4 text-body leading-relaxed text-ink-600">
              {intro}
            </p>
          ) : null}
        </Reveal>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

function PhotoTile({
  href,
  label,
  photo,
  wide = false,
}: {
  href: string;
  label: string;
  photo: SitePhoto;
  wide?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative block overflow-hidden rounded-(--radius-lg) bg-graphite-900",
        wide ? "aspect-[4/3]" : "aspect-[4/5] sm:aspect-[3/4]",
      )}
    >
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes="(min-width: 1024px) 14rem, 45vw"
        className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-career-navy-dark/90 via-career-navy-dark/20 to-transparent"
      />
      <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-[1.05rem] font-semibold leading-tight text-white">
        {label}
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-career-orange">
          {arrow}
        </span>
      </span>
    </Link>
  );
}

const HERO_POINTS: Array<[string, string, string]> = [
  [
    "Software Licensing",
    "/products",
    "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
  ],
  [
    "Cloud & Productivity",
    "/services/cloud",
    "M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18z",
  ],
  ["IT Hardware & Accessories", "/hardware", "M5 6h14v9H5zM3 18h18M9 21h6"],
  [
    "Deployment & Support",
    "/services/microsoft-365",
    "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8",
  ],
  [
    "Renewal Management",
    "/services/software-asset-management",
    "M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5",
  ],
];

const SOLUTIONS: Array<[string, string]> = [
  ["modern-workplace", "Modern Workplace"],
  ["cloud-transformation", "Cloud Transformation"],
  ["design-engineering", "Design & Engineering"],
  ["security-compliance", "Security & Compliance"],
];

const INDUSTRIES: Array<[string, string]> = [
  ["corporate-enterprise", "Corporate & Enterprise"],
  ["manufacturing", "Manufacturing"],
  ["infrastructure-construction", "Architecture & Construction"],
  ["education", "Education"],
  ["healthcare", "Healthcare"],
  ["banking-financial-services", "Financial Services"],
  ["government-psu", "Government & PSU"],
];

const SOFTWARE_AND_HARDWARE: Array<[string, string, string, string]> = [
  [
    "Software",
    "Business applications",
    "Microsoft 365, Windows, Office and server licensing",
    "/microsoft-365",
  ],
  [
    "Software",
    "Creative and design",
    "Adobe, Autodesk, CAD and BIM subscriptions",
    "/adobe",
  ],
  [
    "Hardware",
    "Laptops and desktops",
    "Business-class computers from HP, Lenovo and Acer",
    "/hardware",
  ],
  [
    "Hardware",
    "Servers and storage",
    "Rack servers, storage arrays and backup",
    "/hardware?family=servers",
  ],
  [
    "Hardware",
    "Networking and workstations",
    "Switching, wireless and CAD workstations",
    "/enterprise-it-hardware",
  ],
];

export type HomeCopy = {
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: { href: string; label: string };
    secondaryCta?: { href: string; label: string };
    statLabels: string[];
    showSearch: boolean;
    searchTerms: string[];
  };
  industries: { eyebrow?: string; heading: string; description?: string };
  gem: {
    eyebrow?: string;
    heading: string;
    description?: string;
    tiles: string[];
    bullets: string[];
    bulletsIntro?: string;
  };
  certifications: { eyebrow?: string; heading: string; description?: string };
};

/** The page's own blocks, rendered in their original order around the designed bands. */
export type HomeSlots = Partial<
  Record<
    | "afterBrands"
    | "afterSolutions"
    | "afterCatalogue"
    | "afterProcurement"
    | "afterIndustries"
    | "afterGem"
    | "afterCertifications"
    | "beforeClose",
    React.ReactNode
  >
>;

/** A brand's logo, linked to its page only when it has one; otherwise shown as the same tile, unlinked. */
function BrandLogoLink({ live, href, className, children }: { live: boolean; href: string; className: string; children: React.ReactNode }) {
  return live ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );
}

export async function HomePage({
  copy,
  slots,
}: {
  copy: HomeCopy;
  slots: HomeSlots;
}) {
  const data = await getHomeData();
  const partners = await currentPartnerBadges();
  const liveBrands = new Set(await getLiveBrandSlugs());
  const team = PHOTOS.team;
  const { hero } = copy;
  // The publishers named in the headline, in that order, for the logo row under the buttons.
  const heroBrands = ["microsoft", "adobe", "autodesk", "google-workspace"]
    .map((slug) => data.brands.find((brand) => brand.slug === slug))
    .filter((brand): brand is (typeof data.brands)[number] => Boolean(brand?.logoUrl));

  const values = [
    data.productCount.toLocaleString("en-IN"),
    data.skuCount.toLocaleString("en-IN"),
    data.brandCount.toLocaleString("en-IN"),
    "One",
  ];
  const stats: Array<[string, string]> = values.map((value, index) => [
    value,
    hero.statLabels[index] ?? "",
  ]);

  return (
    <>
      {/* Opening: a light page, the words on the left and the photograph melting into it from the right */}
      <section className="relative isolate overflow-hidden bg-white">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-44 bg-gradient-to-r from-[#e3eeff] via-white to-[#ffeadb]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-24 -z-10 hidden h-52 w-[34rem] rotate-[-8deg] rounded-[50%] bg-gradient-to-r from-[#2f7bf5]/70 to-transparent lg:block"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -right-24 -z-10 hidden h-52 w-[30rem] rotate-[-8deg] rounded-[50%] bg-gradient-to-l from-career-orange/80 to-transparent lg:block"
        />

        <div className="container-page pb-6 pt-8 lg:pb-10 lg:pt-12">
          <div className="grid items-center lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <div className="relative z-10 lg:pr-6">
              {hero.eyebrow ? (
                <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-accent-700">
                  {hero.eyebrow}
                </p>
              ) : null}
              <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.1] tracking-tight text-graphite-900 sm:text-[2.4rem] lg:text-[2.5rem]">
                Microsoft, Adobe, Autodesk &amp; Google Workspace{" "}
                <span className="text-accent-700">Licensing Partner in India</span>
              </h1>
              <p className="mt-4 text-[1.25rem] font-semibold leading-snug text-graphite-900 sm:text-[1.4rem]">
                Find &amp; buy the right software for your business
              </p>
              <p className="mt-2 max-w-xl text-[1rem] leading-relaxed text-ink-600">
                Search, compare and buy genuine licences. {hero.subheadline}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={hero.primaryCta.href}
                    className="inline-flex min-h-12 items-center gap-2 rounded-(--radius-md) bg-accent-700 px-6 font-semibold text-white shadow-md hover:bg-accent-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite-900"
                  >
                    {hero.primaryCta.label} {arrow}
                  </Link>
                  {hero.secondaryCta ? (
                    <Link
                      href={hero.secondaryCta.href}
                      className="inline-flex min-h-12 items-center rounded-(--radius-md) border border-graphite-900 bg-white px-6 font-semibold text-graphite-900 hover:bg-graphite-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-graphite-900"
                    >
                      {hero.secondaryCta.label}
                    </Link>
                  ) : null}
                </div>

              <div className="mt-6 max-w-xl">
                <SearchBox
                  size="lg"
                  label="Search products and solutions"
                  placeholder="Search products, keywords, e.g. Adobe"
                />
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-600">
                  <span>Popular:</span>
                  {(hero.searchTerms.length > 0 ? hero.searchTerms : ["Microsoft 365", "AutoCAD", "Adobe Creative Cloud", "Windows Server"]).map((term) => (
                    <Link
                      key={term}
                      href={`/search?q=${encodeURIComponent(term)}`}
                      rel="nofollow"
                      className="rounded-full border border-line bg-white px-3 py-0.5 text-graphite-900 hover:border-graphite-900"
                    >
                      {term}
                    </Link>
                  ))}
                </p>
              </div>

              {heroBrands.length > 0 ? (
                <ul aria-label="Publishers we supply" className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {heroBrands.map((brand, index) => (
                    <li
                      key={brand.slug}
                      className={cn("flex items-center", index > 0 && "border-l border-line pl-6")}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={brand.logoUrl ?? ""}
                        alt={brand.name}
                        width={120}
                        height={32}
                        className="h-7 w-auto max-w-[8rem] object-contain sm:h-8"
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-(--radius-lg) lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:aspect-auto lg:w-[55%] lg:rounded-none lg:[mask-image:linear-gradient(to_right,transparent,black_38%)]">
              <Image
                src={team.src}
                alt={team.alt}
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 1024px) 56vw, 100vw"
                className="object-cover object-[60%_30%]"
              />
            </div>
          </div>

          <ul className="relative z-10 mt-8 grid grid-cols-2 gap-y-5 rounded-(--radius-lg) border border-line bg-white/95 px-2 py-5 shadow-xl backdrop-blur sm:grid-cols-3 lg:mt-10 lg:grid-cols-5 lg:py-6">
            {HERO_POINTS.map(([label, href, path], index) => (
              <li
                key={label}
                className={cn("px-3", index > 0 && "lg:border-l lg:border-line")}
              >
                <Link
                  href={href}
                  className="flex flex-col items-center gap-2 text-center text-meta font-semibold text-graphite-900 hover:text-accent-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-graphite-900"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-9 w-9 text-career-navy"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={path} />
                  </svg>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Figures */}
      <section
        aria-label="TechZoid at a glance"
        className="border-y border-line bg-white"
      >
        <dl className="container-page grid grid-cols-2 gap-y-5 py-6 lg:grid-cols-4">
          {stats.map(([value, label], index) => (
            <div
              key={label + index}
              className={cn(
                "px-4 lg:px-8",
                index > 0 && "lg:border-l lg:border-line",
              )}
            >
              <dd className="text-[2rem] font-extrabold leading-none text-graphite-900">
                {value}
              </dd>
              <dt className="mt-1.5 text-meta text-ink-600">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Shelves of products, straight under the opening: where a buyer expects to start shopping. */}
      <ProductShelves />
      <ProductBanners />

      {/* The brands, as a plain logo wall under the shelves. */}
      {data.brands.length > 0 ? (
        <section aria-labelledby="home-brand-wall" className="border-b border-line bg-white py-10">
          <div className="container-page text-center">
            <h2 id="home-brand-wall" className="text-[1.5rem] font-bold text-graphite-900 sm:text-[1.75rem]">
              Top brand authorised partner &amp; trusted reseller
            </h2>
            <p className="mx-auto mt-3 max-w-3xl text-[16.5px] leading-relaxed text-ink-600">
              Licensing, cloud, software and hardware from the publishers and manufacturers below, on one quotation and one purchase order.
            </p>
            <ul aria-label="Technology brands we supply" className="mt-8 grid grid-cols-3 items-center gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
              {data.brands.map((brand) => (
                <li key={brand.slug} className="flex justify-center">
                  <BrandLogoLink
                    live={liveBrands.has(brand.slug)}
                    href={brandPagePath(brand.slug)}
                    className="flex h-14 w-full max-w-[9rem] items-center justify-center px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={brand.logoUrl ?? ""}
                      alt={brand.name}
                      loading="lazy"
                      width={120}
                      height={40}
                      className="h-9 w-auto max-w-full object-contain"
                    />
                  </BrandLogoLink>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Partnerships: only designations the brand record may state, with the artwork the publisher issued. */}
      {partners.length > 0 ? (
        <Band
          id="home-partnerships"
          title="Our partnerships"
          intro="Programme designations we hold, shown as each publisher issued them."
        >
          <ul className="flex flex-wrap items-center gap-x-10 gap-y-6">
            {partners.map((partner) => (
              <li key={partner.slug}>
                <Link
                  href={brandPagePath(partner.slug)}
                  className="flex flex-col items-start gap-2 rounded-(--radius-md) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-career-navy"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={partner.badge}
                    alt={`${partner.name} ${partner.label} badge`}
                    {...badgeSize(partner.badge)}
                    loading="lazy"
                    className="h-16 w-auto object-contain"
                  />
                  <span className="text-meta font-medium text-ink-600">
                    {partner.name} {partner.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Band>
      ) : null}

      {slots.afterBrands}

      <Band
        id="home-solutions"
        title="Technology for the way your business works"
        intro="Solutions that enable productivity, innovation, security and growth across your organisation."
      >
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SOLUTIONS.map(([slug, label]) => {
            const photo = photoForPath(`/solutions/${slug}`);
            return photo ? (
              <li key={slug}>
                <PhotoTile
                  href={`/solutions/${slug}`}
                  label={label}
                  photo={photo}
                />
              </li>
            ) : null;
          })}
        </ul>
      </Band>
      <Band
        id="home-software-hardware"
        title="Software and hardware, sourced together."
        intro="Licensing and the machines it runs on, quoted together, ordered on one purchase order and invoiced once."
        className="bg-career-mist"
      >
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {SOFTWARE_AND_HARDWARE.map(([kind, label, detail, href]) => (
            <li key={label}>
              <Link
                href={href}
                className="flex h-full min-h-36 flex-col justify-between rounded-(--radius-lg) border border-line bg-white p-4 hover:border-career-orange focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-career-navy"
              >
                <span>
                  <span className="text-label font-semibold uppercase tracking-wide text-[#b8480a]">
                    {kind}
                  </span>
                  <span className="mt-1 block font-semibold text-graphite-900">
                    {label}
                  </span>
                </span>
                <span className="mt-3 flex items-end justify-between gap-2 text-label text-ink-600">
                  {detail}
                  <span className="text-career-orange">{arrow}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4">
          <Link
            href="/hardware"
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-career-navy hover:underline"
          >
            Browse IT hardware {arrow}
          </Link>
        </p>
      </Band>
      {slots.afterSolutions}
      {slots.afterCatalogue}
      {slots.afterProcurement}

      <Band
        id="home-industries"
        title={copy.industries.heading}
        intro={copy.industries.description}
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {INDUSTRIES.map(([slug, label]) => {
            const photo = photoForPath(`/industries/${slug}`);
            return photo ? (
              <li key={slug}>
                <PhotoTile
                  href={`/industries/${slug}`}
                  label={label}
                  photo={photo}
                  wide
                />
              </li>
            ) : null;
          })}
          <li>
            <Link
              href="/industries"
              className="flex aspect-[4/3] items-center justify-between gap-3 rounded-(--radius-lg) border border-dashed border-career-orange p-4 font-semibold text-[#b8480a] hover:bg-career-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-career-navy"
            >
              All industries {arrow}
            </Link>
          </li>
        </ul>
      </Band>
      {slots.afterIndustries}

      <section aria-labelledby="home-gem" className="py-8 lg:py-10">
        <div className="container-page">
          <div className="grid items-stretch overflow-hidden rounded-(--radius-lg) border border-line bg-career-mist lg:grid-cols-[22rem_minmax(0,1fr)_17rem]">
            <div className="relative min-h-48">
              <Image
                src={PHOTOS.government.src}
                alt={PHOTOS.government.alt}
                fill
                sizes="(min-width: 1024px) 22rem, 92vw"
                className="object-cover"
              />
            </div>
            <div className="p-6 lg:p-8">
              {copy.gem.eyebrow ? (
                <p className="mb-2 text-label font-semibold uppercase tracking-[0.12em] text-[#b8480a]">
                  {copy.gem.eyebrow}
                </p>
              ) : null}
              <h2
                id="home-gem"
                className="text-[1.5rem] font-bold text-graphite-900"
              >
                {copy.gem.heading}
              </h2>
              {copy.gem.description ? (
                <p className="mt-3 text-body leading-relaxed text-ink-600">
                  {copy.gem.description}
                </p>
              ) : null}
              {copy.gem.bullets.length > 0 ? (
                <>
                  {copy.gem.bulletsIntro ? (
                    <p className="mt-4 text-meta font-semibold text-graphite-900">
                      {copy.gem.bulletsIntro}
                    </p>
                  ) : null}
                  <ul className="mt-2 grid gap-1.5 text-meta text-ink-600 sm:grid-cols-2">
                    {copy.gem.bullets.map((item) => (
                      <li key={item} className="flex gap-2">
                        <Tick />
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              <Link
                href="/gem-software-supplier"
                className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-career-navy hover:underline"
              >
                How we supply through GeM {arrow}
              </Link>
            </div>
            <ul className="flex flex-col justify-center gap-2.5 border-t border-line p-6 lg:border-l lg:border-t-0">
              {copy.gem.tiles.map((item) => (
                <li
                  key={item}
                  className="flex gap-2 text-meta text-graphite-900"
                >
                  <Tick />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      {slots.afterGem}

      {data.certifications.length > 0 ? (
        <Band
          id="home-certs"
          title={copy.certifications.heading}
          intro={copy.certifications.description}
        >
          <ul className="grid grid-cols-2 gap-y-5 lg:grid-cols-4">
            {data.certifications.map((cert, index) => (
              <li
                key={cert.id}
                className={cn(
                  "px-4 text-center",
                  index > 0 && "lg:border-l lg:border-line",
                )}
              >
                <p className="text-[1.15rem] font-bold text-graphite-900">
                  {cert.standard}
                </p>
                <p className="mt-1 text-meta text-ink-600">{cert.title}</p>
              </li>
            ))}
          </ul>
        </Band>
      ) : null}
      {slots.afterCertifications}
      {slots.beforeClose}
    </>
  );
}
