import { BRAND_GUIDE_DATA } from "./brand-guides.generated";
import { PLANS_ROUTES } from "./plans";
import { CATEGORY_GUIDE_DATA } from "./category-guides.generated";
import { PRODUCT_GUIDE_DATA } from "./product-guides.generated";

/**
 * Long-form buying guides, written as data.
 *
 * The words live in `content/seo/*.json` and are turned into the two generated
 * modules by `scripts/build-seo-content.mjs`. Prices never appear in them: copy
 * carries `{{price:<slug>}}` tokens that `lib/price-tokens` resolves from the
 * catalogue when a page renders, so a guide cannot quote a stale figure.
 */

export type Faq = { question: string; answer: string };

export type ProductGuide = {
  slug: string;
  displayName: string;
  intro: string;
  included: string;
  whoFor: string;
  vs: {
    alternative: string;
    alternativeSlug: string | null;
    intro: string;
    rows: Array<{ label: string; thisProduct: string; alternative: string }>;
    verdict: string;
  };
  /** The H2 above `licensing`; the Autodesk wording is the default. */
  licensingHeading?: string;
  /** "How to buy" steps, shown just before the "Why buy" list. The body is Markdown. */
  howToBuy?: { heading: string; body: string };
  /** The name used in the page title and H1 where it differs from `displayName`. */
  seoName?: string;
  /** A complete page title, used as written where the standard pattern would not give the title wanted. */
  seoTitle?: string;
  /** A complete meta description, 150–160 characters, used as written. */
  seoDescription?: string;
  /**
   * The H1 where it should lead with the plain product name ("AutoCAD Software")
   * rather than the default "<name> – Price in India".
   */
  h1?: string;
  /** One line under the H1, normally about buying or pricing in India. */
  subheading?: string;
  /** "What is <product>?": a short plain-language explanation, shown near the top. Markdown. */
  whatIs?: string;
  /** "Key features": short bullets, shown straight after `whatIs` and before the price table. */
  features?: string[];
  /**
   * Show only this guide's own FAQs, not the brand's or the product's on top of them. For the
   * pages built to be the single target for a product's price searches, which carry five or
   * six focused questions and nothing else.
   */
  ownFaqsOnly?: boolean;
  licensing: string;
  sysreq: string;
  faqs: Faq[];
  related: string[];
};

export type CategoryGuide = {
  slug: string;
  h1: string;
  title: string;
  description: string;
  intro: string;
  sections: Array<{ heading: string; markdown: string }>;
  products: Array<{ slug: string; use: string; whoFor: string; /** Short label for the comparison table's Type column, e.g. "2D drafting". */ type?: string }>;
  faqs: Faq[];
  related: Array<{ href: string; label: string }>;
  /** Brand hubs the page links to, for categories where TechZoid quotes rather than lists. */
  brands?: string[];
};

export type BrandGuide = {
  slug: string;
  displayName: string;
  /** A complete page title, used as written where the standard "<Brand> Reseller in India" pattern would not match the searches. */
  seoTitle?: string;
  description: string;
  intro: string;
  lines: Array<{ name: string; use: string }>;
  choose: string;
  buying: string;
  faqs: Faq[];
  related: Array<{ href: string; label: string }>;
};

export const PRODUCT_GUIDES: Record<string, ProductGuide> = PRODUCT_GUIDE_DATA;
export const BRAND_GUIDES: Record<string, BrandGuide> = BRAND_GUIDE_DATA;
export const CATEGORY_GUIDES: Record<string, CategoryGuide> = CATEGORY_GUIDE_DATA;

/** The date the guides were last revised, shown on them and used as their sitemap lastmod. */
export const GUIDES_UPDATED = "2026-12-05";

/**
 * Where a product that is listed on several buying guides is linked from: CAD first,
 * then BIM, then video, then architecture. A product is on more than one guide
 * (AutoCAD is on CAD and architecture), and the order of the generated file, which is
 * alphabetical, must not decide which one its breadcrumb names.
 */
const GUIDE_PRIORITY = ["cad-software", "bim-software", "video-editing-software", "architecture-software"];

/** Products that are BIM tools first, even though the CAD guide lists them too. */
const BIM_FIRST = new Set(["revit", "autodesk-revit-lt", "aec-collection", "autodesk-navisworks-simulate"]);

/** The buying-guide page a product belongs to, if any. */
export function categoryPageFor(productSlug: string): { href: string; label: string } | null {
  const matches = Object.values(CATEGORY_GUIDES).filter((guide) => guide.products.some((entry) => entry.slug === productSlug));
  if (matches.length === 0) return null;
  const rank = (slug: string) => {
    if (BIM_FIRST.has(productSlug) && slug === "bim-software") return -1;
    const at = GUIDE_PRIORITY.indexOf(slug);
    return at === -1 ? GUIDE_PRIORITY.length : at;
  };
  const guide = [...matches].sort((a, b) => rank(a.slug) - rank(b.slug))[0]!;
  return { href: `/${guide.slug}`, label: guide.h1.split(":")[0] ?? guide.slug };
}

/** Every route the guides add, for the sitemap. */
export const GUIDE_ROUTES = [...Object.keys(CATEGORY_GUIDES).map((slug) => `/${slug}`), ...PLANS_ROUTES, "/price-list", "/ae", "/ae/microsoft-365"]; // /ae/autodesk, /ae/adobe, /ae/autocad and /ae/adobe-creative-cloud-teams are noindex until UAE prices exist
