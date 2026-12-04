import type { ContentMigration } from "./types";

/**
 * Stage B left three articles with the same H1 as the product pages they link to:
 * "Microsoft 365 Business Basic price in India" was both the article's title and the
 * product page's H1. The product page is the one meant to rank for that search, so each
 * article takes a guide angle that says what only an article can: how the plan is bought,
 * and whether it is the right one.
 *
 * Changed only while the title is still the exact old one, so a title edited in the admin
 * panel is left alone. Idempotent. No URL changes, and the articles keep their links to the
 * product pages.
 */
const EDITS = [
  {
    slug: "microsoft-365-business-standard-price-in-india",
    from: "Microsoft 365 Business Standard price in India",
    title: "Microsoft 365 Business Standard: three ways to buy it",
  },
  {
    slug: "microsoft-365-business-basic-price-in-india",
    from: "Microsoft 365 Business Basic price in India",
    title: "Microsoft 365 Business Basic: is it the right plan?",
    excerpt:
      "Is Microsoft 365 Business Basic the right plan? What it includes, what it leaves out and when to move up to Standard. See the price page for current rates.",
  },
  {
    slug: "microsoft-365-business-premium-price-in-india",
    from: "Microsoft 365 Business Premium price in India",
    title: "Microsoft 365 Business Premium: how to pay across the year",
  },
] as const;

export const m365PlanArticleTitles: ContentMigration = {
  id: "2026-12-m365-plan-article-titles",
  describe: "retitle the three Microsoft 365 plan articles as guides, so the product pages are the only 'price in India' pages",

  async apply(prisma) {
    const notes: string[] = [];
    for (const edit of EDITS) {
      const post = await prisma.blogPost.findUnique({ where: { slug: edit.slug }, select: { id: true, title: true } });
      if (!post || post.title !== edit.from) continue;
      await prisma.blogPost.update({
        where: { id: post.id },
        data: { title: edit.title, ...("excerpt" in edit ? { excerpt: edit.excerpt } : {}), updatedAt: new Date() },
      });
      notes.push(edit.slug);
    }
    return notes.length > 0 ? `retitled ${notes.join(", ")}` : "nothing to do";
  },
};
