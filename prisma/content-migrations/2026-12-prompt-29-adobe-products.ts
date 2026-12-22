import { applyCmsCopy, type CmsCopyEdit } from "./cms-copy";
import type { ContentMigration } from "./types";

/**
 * Prompt 29, part G2: opening sentences for the individual Adobe pages, and one question on the Illustrator product page.
 *
 * Titles, descriptions and prices are untouched: the titles already lead with the product name and "price in India",
 * and no price or product fact is added. The one fact used about the apps is Adobe's own: its Creative Cloud pages say
 * the desktop apps run on Mac and Windows and that Illustrator is offered on desktop and iPad. Not added, because Adobe's
 * pages could not be read for them: an Illustrator web-version answer, and the "Photography plan" wording.
 *
 * Idempotent: a lead is added once, a question only while it is absent, and an edited answer is left alone.
 */
const EDITS: CmsCopyEdit[] = [
  {
    slug: "adobe",
    lead: "Adobe makes Creative Cloud apps such as Photoshop, Illustrator and Premiere Pro, and Acrobat for PDFs, and this page is TechZoid's guide to buying them for a business.",
  },
  {
    slug: "adobe-premiere-pro",
    lead: "Premiere Pro is part of Adobe Creative Cloud, so you can quote it as a single app or inside the full Creative Cloud plan.",
  },
  {
    slug: "adobe-lightroom",
    lead: "Adobe Lightroom is Adobe's application for editing and organising photos, and this page covers Lightroom for teams in India.",
  },
  {
    slug: "adobe-express",
    lead: "Adobe Express is Adobe's app for making social posts, flyers and other content, and this page covers Adobe Express for teams in India.",
  },
];

const FAQS: Array<{ product: string; question: string; answer: string }> = [
  {
    product: "adobe-illustrator-teams",
    question: "How do I download and install Illustrator after buying?",
    answer:
      "Your administrator assigns you a seat in the Adobe Admin Console. Sign in with the account the seat was assigned to, install the Creative Cloud desktop app, and install Illustrator from it. Adobe says its Creative Cloud desktop apps run on both Mac and Windows, and lists Illustrator on desktop and iPad. We help with seat assignment when you order.",
  },
];

export const prompt29AdobeProducts: ContentMigration = {
  id: "2026-12-prompt-29-adobe-products",
  describe: "opening sentences for the individual Adobe pages and an Illustrator install question",

  async apply(prisma) {
    const notes: string[] = [await applyCmsCopy(prisma, EDITS)];
    for (const entry of FAQS) {
      const product = await prisma.product.findUnique({ where: { slug: entry.product }, select: { id: true } });
      if (!product) continue;
      if (await prisma.faq.findFirst({ where: { productId: product.id, question: entry.question }, select: { id: true } })) continue;
      await prisma.faq.create({ data: { productId: product.id, question: entry.question, answer: entry.answer, displayOrder: 5 } });
      notes.push(`FAQ on ${entry.product}`);
    }
    return notes.join("; ");
  },
};
