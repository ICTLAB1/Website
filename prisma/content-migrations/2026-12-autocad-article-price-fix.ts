import type { ContentMigration } from "./types";

/**
 * The AutoCAD price article quoted two prices: the product page's ₹1,07,000 in its title, summary and introduction, and an
 * older ₹1,41,250 (with GST and monthly figures worked from it) in the "price today" section and the FAQ answers.
 *
 * The stale figures are replaced here. The headline prices become price tokens, which the page resolves from the catalogue
 * when it renders, so the article can no longer drift from the product page. The GST amount and the monthly figure are worked from
 * the product page's ₹1,07,000: 18% GST is ₹19,260, and ₹1,07,000 over twelve months is about ₹8,917 a month.
 * Replacing a string that is already gone does nothing, so a rerun is safe.
 */
const SLUG = "autocad-subscription-price-in-india";
const REPLACEMENTS: Array<[string, string]> = [
  ["₹1,41,250", "{{price:autocad}}"],
  ["₹1,66,675", "{{gst:autocad}}"],
  ["₹25,425", "₹19,260"],
  ["₹11,771", "₹8,917"],
];

const apply = (text: string) => REPLACEMENTS.reduce((acc, [from, to]) => acc.split(from).join(to), text);

export const autocadArticlePriceFix: ContentMigration = {
  id: "2026-12-autocad-article-price-fix",
  describe: "one AutoCAD price, taken from the catalogue, throughout the AutoCAD price article",

  async apply(prisma) {
    const post = await prisma.blogPost.findUnique({ where: { slug: SLUG }, select: { id: true, body: true } });
    if (!post) return "article not found";
    let changed = 0;
    const body = apply(post.body);
    if (body !== post.body) {
      await prisma.blogPost.update({ where: { id: post.id }, data: { body } });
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
    return `${changed} piece(s) of the article corrected`;
  },
};
