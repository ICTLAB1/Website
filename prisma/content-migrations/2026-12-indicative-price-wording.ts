import type { ContentMigration } from "./types";

/**
 * "Tentative" becomes "indicative" in stored copy.
 *
 * The site now says prices are indicative, with one disclaimer under every price
 * list. Older page sections, FAQs and blog posts still called the same figures
 * "tentative", which reads as a different promise. Only the word is changed
 * (case kept); no price, product or order is read or written.
 *
 * Idempotent: rows that no longer contain the word are not selected.
 */

const swap = (text: string): string =>
  text.replace(/\bTentative\b/g, "Indicative").replace(/\btentative\b/g, "indicative");

export const indicativePriceWording: ContentMigration = {
  id: "2026-12-indicative-price-wording",
  describe: 'Reword "tentative" to "indicative" in page sections, FAQs and blog posts',
  apply: async (prisma) => {
    let sections = 0;
    let faqs = 0;
    let posts = 0;

    const rows = await prisma.pageSection.findMany({ select: { id: true, data: true } });
    for (const row of rows) {
      const json = JSON.stringify(row.data);
      if (!/tentative/i.test(json)) continue;
      await prisma.pageSection.update({ where: { id: row.id }, data: { data: JSON.parse(swap(json)) } });
      sections += 1;
    }

    const faqRows = await prisma.faq.findMany({
      where: { OR: [{ question: { contains: "entative" } }, { answer: { contains: "entative" } }] },
      select: { id: true, question: true, answer: true },
    });
    for (const row of faqRows) {
      await prisma.faq.update({ where: { id: row.id }, data: { question: swap(row.question), answer: swap(row.answer) } });
      faqs += 1;
    }

    const postRows = await prisma.blogPost.findMany({
      where: { OR: [{ body: { contains: "entative" } }, { excerpt: { contains: "entative" } }] },
      select: { id: true, body: true, excerpt: true },
    });
    for (const row of postRows) {
      await prisma.blogPost.update({ where: { id: row.id }, data: { body: swap(row.body), excerpt: swap(row.excerpt) } });
      posts += 1;
    }

    return `Reworded "tentative" in ${sections} page section(s), ${faqs} FAQ(s), ${posts} blog post(s).`;
  },
};
