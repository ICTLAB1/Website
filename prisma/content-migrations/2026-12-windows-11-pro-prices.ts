import type { ContentMigration } from "./types";

/**
 * Windows 11 Pro: one price on the article, and no price on the full licence.
 *
 * - The article quoted ₹15,887 / ₹18,747 in its text and questions while the product page and the rest of the
 *   article said ₹14,200 / ₹16,756 (₹14,200 plus 18% GST). Every old figure becomes the current one.
 * - The full licence (`WIN11-PRO-FULL`) is quoted on request. It was carrying the upgrade's ₹14,200 in the
 *   catalogue, which put a price in its table row and in the page's structured data. Its price goes back to
 *   none; the page then says "Price on request" and leaves its Offer out. Only changed while it still holds
 *   exactly the upgrade's figure, so a price somebody sets on purpose later is left alone.
 */
const SLUG = "windows-11-pro-upgrade-licence-price-in-india";

const REPLACEMENTS: Array<[string, string]> = [
  ["about ₹18,747", "₹16,756"],
  ["₹18,747", "₹16,756"],
  ["₹15,887", "₹14,200"],
];

export function fixWindowsPrices(text: string): string {
  let out = text;
  for (const [from, to] of REPLACEMENTS) out = out.split(from).join(to);
  return out;
}

export const windows11ProPrices: ContentMigration = {
  id: "2026-12-windows-11-pro-prices",
  describe: "one Windows 11 Pro upgrade price on the article; the full licence is price on request",

  async apply(prisma) {
    const notes: string[] = [];

    const post = await prisma.blogPost.findUnique({ where: { slug: SLUG }, select: { id: true, title: true, excerpt: true, body: true } });
    if (post) {
      const data = { title: fixWindowsPrices(post.title), excerpt: fixWindowsPrices(post.excerpt), body: fixWindowsPrices(post.body) };
      if (data.title !== post.title || data.excerpt !== post.excerpt || data.body !== post.body) {
        await prisma.blogPost.update({ where: { id: post.id }, data });
        notes.push("article text corrected");
      }
    }

    let faqs = 0;
    for (const faq of await prisma.faq.findMany({ where: { topic: `blog:${SLUG}` }, select: { id: true, question: true, answer: true } })) {
      const answer = fixWindowsPrices(faq.answer);
      const question = fixWindowsPrices(faq.question);
      if (answer !== faq.answer || question !== faq.question) {
        await prisma.faq.update({ where: { id: faq.id }, data: { answer, question } });
        faqs += 1;
      }
    }
    notes.push(`${faqs} question(s) corrected`);

    const full = await prisma.productVariant.findUnique({ where: { sku: "WIN11-PRO-FULL" }, select: { id: true, listPriceMinor: true, salePriceMinor: true } });
    if (full && full.listPriceMinor === 1_420_000) {
      await prisma.productVariant.update({ where: { id: full.id }, data: { listPriceMinor: 0, salePriceMinor: null } });
      notes.push("full licence set to price on request");
    }

    return notes.join("; ");
  },
};
