import { z } from "zod";

import { safeMarkImage } from "@/lib/mark-image";

/**
 * Block payload schemas.
 *
 * Each `PageSectionType` has a schema here, applied on write *and* on read.
 *
 * Validating on read matters as much as on write: the payload is JSONB, so a
 * row written by an older version of the app, by a migration, or by hand in
 * psql can hold a shape the renderer does not expect. Parsing on read turns
 * that into one skipped block rather than a failed page — a page missing a
 * section is recoverable, a 500 on a marketing page is not.
 */

const text = (max = 300) => z.string().trim().min(1).max(max);
const optionalText = (max = 300) => z.string().trim().max(max).optional();

/** Internal paths and absolute URLs only: never `javascript:` or `data:`. */
export const safeHref = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (value) =>
      // A protocol-relative href — `//evil.test`, or `/\evil.test`, which
      // browsers normalise to the same thing — starts with a slash and looks
      // internal, but navigates off-site. Someone who can author a menu link
      // or a block could otherwise point "Products" at a phishing page.
      (value.startsWith("/") && !/^\/[/\\]/.test(value)) ||
      value.startsWith("#") ||
      value.startsWith("https://") ||
      value.startsWith("mailto:") ||
      value.startsWith("tel:"),
    { message: "Use a path starting with /, or an https:, mailto: or tel: URL." },
  );

const cta = z.object({ label: text(60), href: safeHref });

/**
 * An image path a block may reference: a file inside the marks directory.
 *
 * Validated with the same function the brand logos and product photographs go
 * through, so there is one definition of "an image this site will load" and a
 * block payload cannot become the exception to it.
 */
const markPath = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine((value) => safeMarkImage(value) !== null, {
    message: "Use a file served from /marks/.",
  });

/** One statistic. `literal` prints `value`; the rest are counted live. */
export const statItemSchema = z.object({
  label: text(80),
  source: z
    .enum(["literal", "productCount", "skuCount", "brandCount", "categoryCount"])
    .default("literal"),
  value: optionalText(40),
});

export const heroSchema = z.object({
  eyebrow: optionalText(80),
  headline: text(200),
  subheadline: optionalText(600),
  primaryCta: cta.optional(),
  secondaryCta: cta.optional(),
  /** Renders the global product search inside the hero. */
  showSearch: z.boolean().optional().default(false),
  tone: z.enum(["dark", "light"]).optional().default("dark"),
  /**
   * Statistics shown inside the hero's own band. Kept here rather than as a
   * separate STAT_BAR block because they sit within the hero's background;
   * a separate block would break the band in two.
   */
  stats: z.array(statItemSchema).max(6).optional().default([]),
  /**
   * Suggested searches offered under the hero search box. Each becomes a link
   * to the search page for that term, so the suggestions can be tuned to what
   * the catalogue actually sells without touching code.
   */
  searchTerms: z.array(text(60)).max(8).optional().default([]),
});

export const richTextSchema = z.object({
  heading: optionalText(200),
  /** Markdown subset; rendered to React elements, never to HTML. */
  markdown: z.string().trim().min(1).max(20_000),
});

export const bulletsSchema = z.object({
  heading: optionalText(200),
  items: z.array(text(400)).min(1).max(40),
});

export const cardsSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  /** Numbers the cards, for step-by-step sequences. */
  numbered: z.boolean().optional().default(false),
  /**
   * Replaces the numeric badge with a worded label, e.g. "Step" renders
   * "Step 1". Only used when the cards are numbered.
   */
  numberLabel: optionalText(20),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional().default(2),
  items: z.array(z.object({ title: text(160), body: text(800) })).min(1).max(24),
});

export const iconPointsSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  items: z.array(z.object({ label: text(80), detail: optionalText(160) })).min(1).max(12),
});

export const linkListSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  layout: z.enum(["cards", "chips", "inline"]).optional().default("cards"),
  /** Affordance shown on each card, e.g. "Read guide". Cards layout only. */
  itemAction: optionalText(40),
  items: z
    .array(z.object({ label: text(120), href: safeHref, description: optionalText(300) }))
    .min(1)
    .max(24),
});

export const keyValueListSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  items: z.array(z.object({ key: text(120), value: text(200) })).min(1).max(30),
});

export const chipListSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  items: z.array(text(120)).min(1).max(60),
  footnote: optionalText(300),
});

export const splitPanelSchema = z.object({
  eyebrow: optionalText(80),
  heading: text(200),
  description: optionalText(800),
  /** Sentence introducing the bullet list, e.g. "We support:". */
  bulletsIntro: optionalText(200),
  bullets: z.array(text(200)).max(12).optional().default([]),
  tiles: z.array(text(80)).max(8).optional().default([]),
  /**
   * A programme mark shown above the heading — GeM, for the panel that states
   * the GeM registration.
   *
   * `src` is checked against the marks directory rather than merely trimmed, so
   * an authored payload cannot point the panel at an arbitrary host, and `alt`
   * is required because the mark is usually the only thing naming the
   * programme.
   */
  logo: z.object({ src: markPath, alt: text(120) }).optional(),
});

export const statBarSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  items: z.array(statItemSchema).min(1).max(6),
});

export const productGridSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  source: z.enum(["manual", "featured", "popular", "brand", "category"]).default("manual"),
  /** Product slugs, for `manual`. Order is preserved as authored. */
  slugs: z.array(z.string().trim().max(200)).max(24).optional().default([]),
  /** Brand or category slug, for the `brand` and `category` sources. */
  ref: optionalText(200),
  limit: z.number().int().min(1).max(24).optional().default(6),
  /** Optional "see more" link beside the heading. */
  action: z.object({ label: text(60), href: safeHref }).optional(),
});

/**
 * A like-for-like price comparison, against a named alternative.
 *
 * Separate from `PRODUCT_GRID` on purpose, and the separation is the point.
 * A product grid is a buying surface: every card carries an Add to Enquiry
 * button and any sale price on it renders as a discount badge with the list
 * price struck through. That is right for the things this company sells and
 * wrong for a competitor named to make an argument — the Zoho Workplace page
 * put Microsoft 365 in its grid to say "ours costs less", and the layout gave
 * the alternative the only promotional badge on the page.
 *
 * So this renders no purchase action and no badge. What it does render is the
 * price a buyer would actually pay for each, read live from the catalogue: a
 * comparison built on a competitor's list price while the site quietly sells it
 * cheaper is a comparison that flatters itself, and one typed into page content
 * is wrong the day either price moves.
 */
export const priceComparisonSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  /** The product this page is about — marked as the subject of the comparison. */
  ourSlug: text(200),
  /** What it is being compared against. Ordered as authored. */
  againstSlugs: z.array(z.string().trim().min(1).max(200)).min(1).max(3),
  /**
   * What the figures are measured on — "per seat, annual commitment", and any
   * caveat. Not generated: the basis differs per comparison and stating the
   * wrong one is worse than stating none.
   */
  note: optionalText(300),
});

export const collectionGridSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  kind: z.enum(["brands", "categories", "services", "posts", "postCategories", "certifications"]),
  limit: z.number().int().min(1).max(24).optional().default(8),
  layout: z.enum(["grid", "strip", "carousel"]).optional().default("grid"),
  /** Optional link beside the heading. */
  action: z.object({ label: text(60), href: safeHref }).optional(),
});

/**
 * A moving belt of publisher and manufacturer marks.
 *
 * Two things this block deliberately does not do.
 *
 * It does not store logos. The payload names a source and the artwork is read
 * from `Brand.logoUrl` when the page renders, so the belt cannot outlive the
 * catalogue it advertises: a brand deleted in the admin panel leaves the belt
 * in the same request, and a mark replaced there is replaced here.
 *
 * And it does not name customers either. `source: "clients"` reads the
 * ClientLogo table, where each row carries who granted permission, where the
 * evidence is and the date it was confirmed — and `lib/client-logo` will not
 * release a mark without all three. So a customer strip is something an
 * administrator populates with recorded permissions, not something an author
 * types into a block payload.
 */
export const logoMarqueeSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  /**
   * `withLogo` is the default and the only one that guarantees a belt made of
   * artwork. `all` admits brands with no file on file, which render as the
   * lettered wordmark — correct, but a row of coloured initials moving past is
   * not what anyone means by a logo strip.
   */
  source: z.enum(["withLogo", "all", "manual", "clients"]).optional().default("withLogo"),
  /** Brand slugs, in order, for `manual`. Ignored by the other two sources. */
  slugs: z.array(z.string().trim().min(1).max(120)).max(40).optional().default([]),
  limit: z.number().int().min(4).max(60).optional().default(24),
  /**
   * How long one full pass takes. Named rather than numeric because the honest
   * range is narrow: below about 25 seconds the belt is distracting on a
   * marketing page, and above about 70 it reads as broken rather than slow.
   */
  speed: z.enum(["slow", "steady", "brisk"]).optional().default("steady"),
  /** Right-to-left by default; `true` runs it the other way. */
  reverse: z.boolean().optional().default(false),
  /**
   * How the marks are laid out.
   *
   * `belt` moves; `wall` is a static grid. The choice is really about how many
   * marks there are: a belt with eight logos on it spends most of every pass
   * showing the gap between the end of the row and the start of the copy, and
   * a wall of forty is a wall nobody reads. Under about a dozen, use a wall.
   */
  layout: z.enum(["belt", "wall"]).optional().default("belt"),
  /**
   * Desaturate the marks until they are hovered.
   *
   * Off by default, and deliberately opt-in rather than the usual default.
   * A greyscale filter is a modification of the artwork, and several of the
   * organisations whose marks may end up here publish rules against exactly
   * that — the government logo pack supplied for this site says "do not redraw
   * or modify government emblems, preserve official proportions and colors" in
   * as many words. A per-section switch means a wall of commercial brands can
   * have the effect without a wall of emblems inheriting it.
   */
  desaturate: z.boolean().optional().default(false),
  /** Optional link beside the heading. */
  action: z.object({ label: text(60), href: safeHref }).optional(),
});

/**
 * The sectors this business supplies, as a filterable grid.
 *
 * Stores no sector. The rows come from the Industry table at render time, so
 * the grid, the filter chips, the sixteen detail pages and the sitemap are all
 * reading one list — which is the only way an edit reaches all four.
 */
export const industryGridSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  /**
   * Whether to show the filter chips.
   *
   * Off for a short grid. The chips are worth their space when there are more
   * cards than a reader will scan, and are clutter above a row of four.
   */
  filterable: z.boolean().optional().default(true),
  limit: z.number().int().min(1).max(40).optional().default(24),
  /** Optional link beside the heading. */
  action: z.object({ label: text(60), href: safeHref }).optional(),
});

export const faqSchema = z.object({
  heading: optionalText(200),
  /**
   * `brand` and `topic` read live FAQ rows, so a question edited in the admin
   * panel updates every page showing it. `manual` is for one-off questions
   * that belong to a single page.
   */
  source: z.enum(["brand", "topic", "manual", "page"]).default("page"),
  ref: optionalText(200),
  items: z
    .array(z.object({ question: text(400), answer: text(4000) }))
    .max(30)
    .optional()
    .default([]),
});

/**
 * Renders the company identity panel.
 *
 * Stores no identity itself — the values come from environment configuration
 * at render time, which is where business identity deliberately lives. The
 * block only says "show that panel here", so an administrator can place it
 * without being able to edit a GSTIN through the CMS.
 */
export const companyInfoSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(800),
  /**
   * Which set of configured details to show.
   *
   * `identity` is the registration and contact panel an about page wants.
   * `grievance` is the grievance officer, which the Consumer Protection
   * (E-Commerce) Rules 2020 require a seller to publish, and which belongs on
   * the legal pages rather than beside the marketing copy.
   */
  fields: z.enum(["identity", "grievance", "all"]).optional().default("identity"),
  /**
   * Whether to name the proprietor, partner or managing director in the panel.
   *
   * Opt-in rather than part of `identity`, because `identity` is also half of
   * `all` — the set the terms, privacy and refund pages show. Naming an
   * individual is worth doing once, on the page that introduces the company,
   * and repeating it at the foot of every legal page would put a person's name
   * under four more headings without adding anything a reader came for.
   */
  showDirector: z.boolean().optional().default(false),
  footnote: optionalText(1200),
});

/**
 * Customer testimonials, pulled live from the testimonial table.
 *
 * The block carries no quotes of its own — only which ones to show and how many.
 * That is deliberate and it is the same decision `PRODUCT_GRID` makes: a quote
 * typed into a page block would be a testimonial with no consent record behind
 * it, and consent is the thing that makes publishing one permissible. Everything
 * here comes from a row that has one.
 *
 * `source` picks the set. "featured" is the handful marked for the front page;
 * "all" is everything published, newest first, for a dedicated page.
 */
export const testimonialsSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(800),
  source: z.enum(["featured", "all"]).optional().default("featured"),
  limit: z.coerce.number().int().min(1).max(24).optional().default(3),
  /**
   * What to say when there are none — which is the state this site ships in,
   * and will stay in until real customers have given real quotes. Empty means
   * the block renders nothing at all rather than an empty heading, so a page
   * with this on it does not look broken before the first testimonial arrives.
   */
  emptyText: optionalText(400),
});

export const noticeSchema = z.object({
  tone: z.enum(["info", "warning"]).optional().default("info"),
  heading: optionalText(200),
  markdown: z.string().trim().min(1).max(4000),
});

export const ctaBannerSchema = z.object({
  heading: text(200),
  body: optionalText(800),
  primaryCta: cta.optional(),
  secondaryCta: cta.optional(),
  /**
   * Offers the configured enterprise (or sales) address as a mailto action.
   * The address itself comes from server configuration, never from the stored
   * payload - the same rule the company information block follows. When no
   * address is configured the action is simply omitted.
   */
  showContactEmail: z.boolean().optional().default(false),
  tone: z.enum(["dark", "light", "accent"]).optional().default("dark"),
});

export const plansSchema = z.object({
  eyebrow: optionalText(80),
  heading: optionalText(200),
  description: optionalText(600),
  items: z
    .array(
      z.object({
        name: text(120),
        summary: text(400),
        points: z.array(text(200)).max(12).optional().default([]),
        productSlug: optionalText(200),
      }),
    )
    .min(1)
    .max(8),
});

/**
 * A feature-comparison table: one row per capability, one column per plan.
 *
 * Deliberately not a free-text table. Every cell is one of three states —
 * included, available as an add-on, or absent — because a comparison table is
 * a page full of capability claims and free text is how a claim gets written
 * that nobody can check. "Plan 2" and "Web only" are real answers Microsoft's
 * own chart gives, so a `note` carries those; what a `note` cannot do is turn
 * an absence into a sentence.
 *
 * Columns are named rather than taken from the products, so a table can
 * compare editions this catalogue does not stock a row for, and so a renamed
 * product cannot silently relabel a column of claims.
 */
const comparisonTableSchema = z.object({
  eyebrow: z.string().trim().max(80).optional(),
  heading: z.string().trim().max(160).optional(),
  description: z.string().trim().max(600).optional(),
  /** The plan names, left to right. The first table column is the feature. */
  columns: z.array(z.string().trim().min(1).max(60)).min(2).max(6),
  groups: z
    .array(
      z.object({
        heading: z.string().trim().min(1).max(120),
        rows: z
          .array(
            z.object({
              label: z.string().trim().min(1).max(200),
              /**
               * One entry per column, in the same order. A row with the wrong
               * number of cells is rejected rather than padded: a short row
               * would silently read as "absent" for the columns it omits,
               * which is a claim about a plan nobody made.
               */
              cells: z
                .array(
                  z.union([
                    z.literal("yes"),
                    z.literal("addon"),
                    z.literal("no"),
                    z.object({ note: z.string().trim().min(1).max(40) }),
                  ]),
                )
                .min(2)
                .max(6),
            }),
          )
          .min(1)
          .max(60),
      }),
    )
    .min(1)
    .max(20),
  /** Where the comparison came from, shown under the table. */
  source: z.string().trim().max(200).optional(),
}).superRefine((data, ctx) => {
  /*
   * One cell per column, which the field above said was enforced and was not.
   *
   * `cells` was bounded `min(2).max(6)` and `columns` the same, independently,
   * so a two-cell row in a three-column table parsed cleanly. The renderer maps
   * over the cells, so that row renders two of three columns: the last plan
   * silently loses its mark, and a row whose cells were meant for the second
   * and third plans has them drawn under the first and second. Either way the
   * table states a capability claim about a plan that nobody made — the exact
   * outcome the comment on `cells` was written to rule out.
   *
   * Nothing in the catalogue is in that state: both Microsoft tables are
   * generated by coordinate from the published charts and every row carries
   * three. The hole is the admin panel, where this block is edited as raw JSON
   * and a hand-typed row is one dropped comma away from being short.
   *
   * Reported against the row that is wrong rather than the block, so the editor
   * is told which line to fix instead of being handed the whole table back.
   */
  for (const [groupIndex, group] of data.groups.entries()) {
    for (const [rowIndex, row] of group.rows.entries()) {
      if (row.cells.length === data.columns.length) continue;
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["groups", groupIndex, "rows", rowIndex, "cells"],
        message: `This row has ${row.cells.length} cells but the table has ${data.columns.length} columns. Give it one cell per column.`,
      });
    }
  }
});

export const BLOCK_SCHEMAS = {
  HERO: heroSchema,
  RICH_TEXT: richTextSchema,
  BULLETS: bulletsSchema,
  CARDS: cardsSchema,
  ICON_POINTS: iconPointsSchema,
  LINK_LIST: linkListSchema,
  KEY_VALUE_LIST: keyValueListSchema,
  CHIP_LIST: chipListSchema,
  SPLIT_PANEL: splitPanelSchema,
  STAT_BAR: statBarSchema,
  PRODUCT_GRID: productGridSchema,
  PRICE_COMPARISON: priceComparisonSchema,
  COLLECTION_GRID: collectionGridSchema,
  LOGO_MARQUEE: logoMarqueeSchema,
  INDUSTRY_GRID: industryGridSchema,
  FAQ: faqSchema,
  COMPANY_INFO: companyInfoSchema,
  NOTICE: noticeSchema,
  CTA_BANNER: ctaBannerSchema,
  PLANS: plansSchema,
  COMPARISON_TABLE: comparisonTableSchema,
  TESTIMONIALS: testimonialsSchema,
} as const;

export type BlockType = keyof typeof BLOCK_SCHEMAS;
export const BLOCK_TYPES = Object.keys(BLOCK_SCHEMAS) as BlockType[];

export type BlockData<T extends BlockType> = z.infer<(typeof BLOCK_SCHEMAS)[T]>;

/** A block whose payload has been validated against its type's schema. */
export type ParsedBlock = {
  [T in BlockType]: { id: string; type: T; data: BlockData<T> };
}[BlockType];

export function isBlockType(value: unknown): value is BlockType {
  return typeof value === "string" && Object.hasOwn(BLOCK_SCHEMAS, value);
}

/**
 * Validates one stored row.
 *
 * Returns null rather than throwing: the caller filters those out, so one bad
 * row costs a section rather than the page.
 */
export function parseBlock(row: { id: string; type: string; data: unknown }): ParsedBlock | null {
  if (!isBlockType(row.type)) return null;
  const parsed = BLOCK_SCHEMAS[row.type].safeParse(row.data);
  if (!parsed.success) return null;
  return { id: row.id, type: row.type, data: parsed.data } as ParsedBlock;
}

/**
 * The payload a newly added block starts from.
 *
 * Every entry must satisfy its own schema, or that block type cannot be created
 * at all — a failure invisible until someone tries to add one. A unit test
 * asserts exactly that, which is only meaningful because this is the single
 * definition the admin action also uses.
 */
export const BLOCK_SEEDS: { [T in BlockType]: BlockData<T> } = {
  HERO: heroSchema.parse({ headline: "New heading", tone: "dark", showSearch: false }),
  RICH_TEXT: richTextSchema.parse({ markdown: "New paragraph." }),
  BULLETS: bulletsSchema.parse({ items: ["First point"] }),
  CARDS: cardsSchema.parse({ items: [{ title: "Card title", body: "Card body." }] }),
  ICON_POINTS: iconPointsSchema.parse({ items: [{ label: "Point" }] }),
  LINK_LIST: linkListSchema.parse({ items: [{ label: "Link", href: "/" }] }),
  KEY_VALUE_LIST: keyValueListSchema.parse({ items: [{ key: "Name", value: "Value" }] }),
  CHIP_LIST: chipListSchema.parse({ items: ["Item"] }),
  SPLIT_PANEL: splitPanelSchema.parse({ heading: "New panel" }),
  STAT_BAR: statBarSchema.parse({ items: [{ label: "Products", source: "productCount" }] }),
  PRODUCT_GRID: productGridSchema.parse({ source: "featured", limit: 6 }),
  /*
   * Placeholder slugs that match no product, so a newly added block renders
   * "Nothing to compare" until an author names two. They cannot be empty —
   * every slug here is a non-empty string by schema, and an empty seed throws
   * at module load rather than at the point of use — and they must not name a
   * real competitor, or adding this block anywhere would publish a comparison
   * nobody wrote.
   */
  PRICE_COMPARISON: priceComparisonSchema.parse({
    heading: "How it compares",
    ourSlug: "our-product-slug",
    againstSlugs: ["alternative-product-slug"],
  }),
  COLLECTION_GRID: collectionGridSchema.parse({ kind: "brands", limit: 8 }),
  LOGO_MARQUEE: logoMarqueeSchema.parse({ heading: "Brands we supply" }),
  INDUSTRY_GRID: industryGridSchema.parse({ heading: "Industries we serve" }),
  FAQ: faqSchema.parse({ source: "page" }),
  COMPANY_INFO: companyInfoSchema.parse({ heading: "Company information" }),
  NOTICE: noticeSchema.parse({ tone: "info", markdown: "Something worth saying before the rest of the page." }),
  CTA_BANNER: ctaBannerSchema.parse({ heading: "New call to action", tone: "dark" }),
  PLANS: plansSchema.parse({ items: [{ name: "Plan", summary: "What it includes." }] }),
  COMPARISON_TABLE: comparisonTableSchema.parse({
    columns: ["Plan A", "Plan B"],
    groups: [{ heading: "Group", rows: [{ label: "Feature", cells: ["yes", "no"] }] }],
  }),
  TESTIMONIALS: testimonialsSchema.parse({ heading: "What our customers say", source: "featured", limit: 3 }),
};

/** Human labels for the block picker in the admin panel. */
export const BLOCK_LABELS: Record<BlockType, string> = {
  HERO: "Hero",
  RICH_TEXT: "Rich text",
  BULLETS: "Bullet list",
  CARDS: "Card grid",
  ICON_POINTS: "Icon points",
  LINK_LIST: "Link list",
  KEY_VALUE_LIST: "Key/value list",
  CHIP_LIST: "Chip list",
  SPLIT_PANEL: "Split panel",
  STAT_BAR: "Statistics bar",
  PRODUCT_GRID: "Product grid",
  PRICE_COMPARISON: "Price comparison",
  COLLECTION_GRID: "Collection grid",
  LOGO_MARQUEE: "Logo marquee",
  INDUSTRY_GRID: "Industry grid",
  FAQ: "FAQ",
  COMPANY_INFO: "Company information",
  NOTICE: "Notice",
  CTA_BANNER: "Call to action",
  PLANS: "Plan comparison",
  COMPARISON_TABLE: "Comparison table",
  TESTIMONIALS: "Testimonials",
};
