import type { ContentMigration } from "./types";

/**
 * The Business Basic price article typed ₹2,040 (from the November price list), with ₹170 a month and ₹2,407 with GST worked
 * from it. The catalogue price is ₹1,632 (the December price file), so the product page and the article disagreed.
 *
 * The article now reads its figures from the catalogue when the page renders: the yearly price, the monthly figure, the GST
 * and the total with GST. The FAQ answers are fixed the same way. Replacing text that is already gone does nothing, so a rerun is safe.
 */
const SLUG = "microsoft-365-business-basic-price-in-india";
const PRODUCT = "microsoft-365-business-basic";

const REPLACEMENTS: Array<[string, string]> = [
  ["about ₹2,407 per user per year", `about {{gst:${PRODUCT}}} per user per year`],
  ["₹2,040 per user per year", `{{price:${PRODUCT}}} per user per year`],
  ["₹170 a month", `{{month:${PRODUCT}}} a month`],
  ["The ₹2,040 excludes GST", `The {{price:${PRODUCT}}} excludes GST`],
  ["about ₹367", `about {{gstamt:${PRODUCT}}}`],
];

const apply = (text: string) => REPLACEMENTS.reduce((acc, [from, to]) => acc.split(from).join(to), text);

export const basicArticlePriceTokens: ContentMigration = {
  id: "2026-12-basic-article-price-tokens",
  describe: "the Business Basic price article reads its price, GST, total and monthly figure from the catalogue",

  async apply(prisma) {
    const post = await prisma.blogPost.findUnique({ where: { slug: SLUG }, select: { id: true, body: true, excerpt: true } });
    if (!post) return "article not found";
    let changed = 0;
    const body = apply(post.body);
    const excerpt = apply(post.excerpt);
    if (body !== post.body || excerpt !== post.excerpt) {
      await prisma.blogPost.update({ where: { id: post.id }, data: { body, excerpt } });
      changed += 1;
    }
    const faqs = await prisma.faq.findMany({ where: { topic: `blog:${SLUG}` }, select: { id: true, question: true, answer: true } });
    for (const faq of faqs) {
      const answer = apply(faq.answer);
      const question = apply(faq.question);
      if (answer !== faq.answer || question !== faq.question) {
        await prisma.faq.update({ where: { id: faq.id }, data: { answer, question } });
        changed += 1;
      }
    }
    return `${changed} piece(s) of the article now read the catalogue`;
  },
};
