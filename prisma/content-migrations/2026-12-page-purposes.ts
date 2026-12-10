import type { ContentMigration } from "./types";

/**
 * Stop the pages on one subject competing for the same search.
 *
 * For each "price in India" search one page is the owner and keeps a title that
 * says so. The other pages on the subject now say what they are for, and open
 * by pointing at the owner (that link is drawn by `OwnerLink` from
 * `src/lib/content/owner-links.ts`; this migration changes only the stored
 * title, description and headline).
 *
 * Every edit applies only where the stored value is still the one it replaces,
 * so a title somebody has rewritten in the admin panel is left alone, and a
 * second run changes nothing. No address changes here.
 *
 * Links to the two Microsoft 365 plan pages that now redirect
 * (`/microsoft-365/business-standard` and `/business-premium`) are pointed at
 * the product pages, so nobody is sent through a redirect, and the one place the
 * owner phrase pointed at a non-owner page is repointed at the owner.
 */

type PageEdit = {
  slug: string;
  /** Stored titles this replaces; either may be in the file with or without the site suffix. */
  fromTitles: string[];
  title: string;
  fromDescription?: string;
  description?: string;
  fromHeadline?: string;
  headline?: string;
};

const SUFFIX = " | TechZoid";

export const PAGE_EDITS: PageEdit[] = [
  {
    slug: "microsoft-365",
    fromTitles: ["Microsoft 365 India – Plans for Business & Home"],
    title: "Microsoft 365 Licensing from a CSP Partner",
    fromDescription:
      "Microsoft 365 productivity suite in India: Business Basic, Standard, Premium and Enterprise plans compared, price excl. GST. GST invoice. Get a quote today.",
    description:
      "Microsoft 365 licensing from a Microsoft CSP partner in India: Business Basic, Standard, Premium and Enterprise plans. GST invoice. Get a quote today.",
    fromHeadline: "Microsoft 365, sized to what your teams actually use",
    headline: "Microsoft 365 licensing from a CSP partner",
  },
  {
    slug: "autocad",
    fromTitles: ["Buy AutoCAD Licence | AutoCAD Reseller in India"],
    title: "Buy AutoCAD Licence — Autodesk Reseller",
    fromDescription:
      "AutoCAD subscriptions with all seven industry toolsets: 2D drafting, 3D design, web and mobile access. Supplied in India with a GST invoice. Get a quote today.",
    description:
      "Buy an AutoCAD licence from an Autodesk reseller in India: the subscription with all seven industry toolsets, supplied with a GST invoice. Get a quote today.",
    fromHeadline: "AutoCAD, with the industry toolsets included",
    headline: "Buy AutoCAD licence — Autodesk reseller",
  },
];

type PostEdit = {
  slug: string;
  fromTitle: string;
  title: string;
  fromExcerpt?: string;
  excerpt: string;
};

export const POST_EDITS: PostEdit[] = [
  // The owners of the AutoCAD and Adobe "price in India" searches.
  {
    slug: "autocad-subscription-price-in-india",
    fromTitle: "AutoCAD subscription explained: plans, renewals and how to save",
    title: "AutoCAD Price in India: Subscription Plans Explained",
    excerpt:
      "AutoCAD price in India explained: how a named-user subscription is charged, renewals, multi-year terms and ways to save. GST invoice. Get a quote today.",
  },
  {
    slug: "adobe-creative-cloud-price-in-india",
    fromTitle: "What Adobe Creative Cloud costs a business in India, and what changes the figure",
    title: "Adobe Creative Cloud Price in India: What a Business Pays",
    excerpt:
      "Adobe Creative Cloud price in India for a business: what the per-seat figure covers, what changes it and what GST adds. Genuine licences. Get a quote today.",
  },
  // The three Microsoft 365 plan articles: Standard and Premium explain how to buy; Basic explains the plan, and the product page owns the price.
  {
    slug: "microsoft-365-business-standard-price-in-india",
    fromTitle: "Microsoft 365 Business Standard: three ways to buy it",
    title: "Microsoft 365 Business Standard: How to Buy and License It",
    excerpt:
      "How to buy and license Microsoft 365 Business Standard: the three ways to buy it and how each commitment works. GST invoice supplied. Get a quote today.",
  },
  {
    slug: "microsoft-365-business-basic-price-in-india",
    fromTitle: "Microsoft 365 Business Basic: is it the right plan?",
    title: "Microsoft 365 Business Basic: what you get and limits",
    excerpt:
      "What Microsoft 365 Business Basic includes, where it stops and when to move up to Standard. Supplied in India with a GST invoice. Get a quote today.",
  },
  {
    slug: "microsoft-365-business-premium-price-in-india",
    fromTitle: "Microsoft 365 Business Premium: how to pay across the year",
    title: "Microsoft 365 Business Premium: How to Buy and Pay",
    excerpt:
      "How to buy Microsoft 365 Business Premium: the two ways to pay for the plan and how each commitment works. GST invoice supplied. Get a quote today.",
  },
];

/** Plan pages that now redirect, and where they go. */
const REDIRECTED_LINKS: Array<[RegExp, string]> = [
  [/\/microsoft-365\/business-standard(?![\w-])/g, "/products/microsoft-365-business-standard"],
  [/\/microsoft-365\/business-premium(?![\w-])/g, "/products/microsoft-365-business-premium"],
];

/** "AutoCAD price in India" belongs to the guide, so a link that used it for the product page now says what that page is. */
const REWORDED_LINKS: Array<[RegExp, string]> = [
  [/\[AutoCAD price in India\]\(\/products\/autocad\)/g, "[AutoCAD 2026 subscription page](/products/autocad)"],
  [/\[Adobe Creative Cloud price in India\]\(\/products\/adobe-creative-cloud-all-apps-teams\)/g, "[Creative Cloud All Apps for Teams](/products/adobe-creative-cloud-all-apps-teams)"],
];

export function rewriteLinks(text: string): string {
  let out = text;
  for (const [from, to] of REDIRECTED_LINKS) out = out.replace(from, to);
  for (const [from, to] of REWORDED_LINKS) out = out.replace(from, to);
  return out;
}

function withSuffixLike(title: string, stored: string): string {
  return stored.endsWith(SUFFIX) ? `${title}${SUFFIX}` : title;
}

export const pagePurposes: ContentMigration = {
  id: "2026-12-page-purposes",
  describe: "give each page on a shared subject its own purpose: owners keep 'price in India', the rest say what they are for",

  async apply(prisma) {
    const notes: string[] = [];

    // 1. CMS pages -------------------------------------------------------------
    let pages = 0;
    for (const edit of PAGE_EDITS) {
      const page = await prisma.page.findUnique({
        where: { slug: edit.slug },
        select: { id: true, title: true, description: true, sections: { select: { id: true, type: true, data: true } } },
      });
      if (!page) {
        notes.push(`${edit.slug}: not found`);
        continue;
      }
      const bare = page.title.endsWith(SUFFIX) ? page.title.slice(0, -SUFFIX.length) : page.title;
      const data: { title?: string; description?: string } = {};
      if (edit.fromTitles.includes(bare)) data.title = withSuffixLike(edit.title, page.title);
      if (edit.description && page.description === edit.fromDescription) data.description = edit.description;
      if (Object.keys(data).length > 0) {
        await prisma.page.update({ where: { id: page.id }, data });
        pages += 1;
      }
      if (edit.headline) {
        const hero = page.sections.find(
          (row) => row.type === "HERO" && (row.data as Record<string, unknown> | null)?.headline === edit.fromHeadline,
        );
        if (hero) {
          await prisma.pageSection.update({
            where: { id: hero.id },
            data: { data: { ...(hero.data as Record<string, unknown>), headline: edit.headline } },
          });
          pages += 1;
        }
      }
    }
    notes.push(`${pages} page edit(s)`);

    // 2. Articles --------------------------------------------------------------
    let posts = 0;
    for (const edit of POST_EDITS) {
      const post = await prisma.blogPost.findUnique({ where: { slug: edit.slug }, select: { id: true, title: true, excerpt: true } });
      if (!post || post.title !== edit.fromTitle) continue;
      await prisma.blogPost.update({ where: { id: post.id }, data: { title: edit.title, excerpt: edit.excerpt } });
      posts += 1;
    }
    notes.push(`${posts} article(s) retitled`);

    // 3. Links -----------------------------------------------------------------
    let links = 0;

    const sections = await prisma.pageSection.findMany({ select: { id: true, data: true } });
    for (const row of sections) {
      const before = JSON.stringify(row.data);
      const after = rewriteLinks(before);
      if (after !== before) {
        await prisma.pageSection.update({ where: { id: row.id }, data: { data: JSON.parse(after) } });
        links += 1;
      }
    }

    const bodies = await prisma.blogPost.findMany({ select: { id: true, body: true } });
    for (const row of bodies) {
      const after = rewriteLinks(row.body);
      if (after !== row.body) {
        await prisma.blogPost.update({ where: { id: row.id }, data: { body: after } });
        links += 1;
      }
    }

    const faqs = await prisma.faq.findMany({ select: { id: true, answer: true } });
    for (const row of faqs) {
      const after = rewriteLinks(row.answer);
      if (after !== row.answer) {
        await prisma.faq.update({ where: { id: row.id }, data: { answer: after } });
        links += 1;
      }
    }

    const nav = await prisma.navigationItem.findMany({ where: { href: { not: null } }, select: { id: true, href: true } });
    for (const row of nav) {
      const after = rewriteLinks(row.href ?? "");
      if (after !== row.href) {
        await prisma.navigationItem.update({ where: { id: row.id }, data: { href: after } });
        links += 1;
      }
    }
    notes.push(`${links} record(s) had a link updated`);

    return notes.join("; ");
  },
};
