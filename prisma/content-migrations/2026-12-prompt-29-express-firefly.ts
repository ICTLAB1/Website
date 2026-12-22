import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Prompt 29, part G3: questions for the Adobe Express page and one new article on Adobe Firefly.
 *
 * Facts come from Adobe's own pages, read on 22 December 2026: adobe.com/express and its pricing and teams pages
 * (what Express is, that Teams adds brand kits, template locking and an admin console, that it works in a browser and
 * on mobile), adobe.com's Firefly home, plans and features pages (credits by plan, the "commercially safe" wording),
 * and the India Creative Cloud for teams page (which plans name Express and Firefly). No price from Adobe's US pages is
 * used. Adobe's India page does not list Express for teams as a plan of its own; that is said plainly in the answer
 * and nothing is claimed about Adobe's reseller programme.
 *
 * Idempotent: the article is created only while its address is free, and a question is added only while its text is absent.
 */
const ARTICLE = "adobe-firefly-for-business-india-creative-cloud";

const EXPRESS_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: "What is Adobe Express for teams?",
    answer:
      "Adobe describes Adobe Express as an app for making social posts, images, videos, flyers and more. Its Teams plan, as Adobe lists it, adds brand kits, controls and template locking, an Admin Console for managing users and consolidated billing, and company ownership of projects and assets. TechZoid quotes Adobe Express for teams per named user, with a GST invoice.",
  },
  {
    question: "Can I use Adobe Express online?",
    answer:
      "Yes. Adobe says its Free, Premium and Teams plans work on desktop browsers and on mobile phones, so people can make a post or a flyer without installing a desktop app.",
  },
  {
    question: "What is the difference between Adobe Express Free, Premium and Teams?",
    answer:
      "Adobe lists a Free plan, a paid Premium plan, Teams and Enterprise. Teams is the one built for companies: the administrator assigns and removes licences, billing is consolidated, and brand controls keep material on-brand. Adobe's own plan details and limits change, so we confirm what a plan includes on your quotation.",
  },
  {
    question: "Is Adobe Express included in Creative Cloud?",
    answer:
      "Adobe's pages list Express as part of some plans. Its Express pricing page shows an Express Premium plan in the Creative Cloud Pro card, and its India page for Creative Cloud for teams says Photoshop for teams includes Adobe Express. Check what the plan you already hold includes before you buy extra Express seats; we can do that check for you.",
  },
  {
    question: "Does Adobe sell Adobe Express for teams through resellers in India?",
    answer:
      "Adobe's India page for Creative Cloud for teams does not list Express for teams as a separate plan, so we cannot point you to an Adobe statement on it. TechZoid is an Adobe Certified Reseller, and Adobe Express for teams is in our catalogue: send your requirement through the enquiry form and we will confirm availability and the licensing on a written quotation.",
  },
];

export const prompt29ExpressFirefly: ContentMigration = {
  id: "2026-12-prompt-29-express-firefly",
  describe: "Adobe Express questions and the Adobe Firefly for business article",

  async apply(prisma) {
    const notes: string[] = [];

    for (const post of SEO_POSTS.filter((entry) => entry.slug === ARTICLE)) {
      const existing = await prisma.blogPost.findUnique({ where: { slug: post.slug }, select: { id: true } });
      if (!existing) {
        await prisma.blogPost.create({
          data: {
            slug: post.slug,
            title: post.title,
            excerpt: post.excerpt,
            body: post.body,
            category: post.category,
            tags: post.tags,
            readMinutes: post.readMinutes,
            status: "PUBLISHED",
            publishedAt: new Date(),
          },
        });
        notes.push(`/blog/${post.slug} published`);
      }
      const topic = `blog:${post.slug}`;
      if ((await prisma.faq.count({ where: { topic } })) === 0) {
        await prisma.faq.createMany({ data: post.faqs.map((faq, index) => ({ ...faq, topic, displayOrder: (index + 1) * 10 })) });
      }
    }

    const have = await prisma.faq.findMany({ where: { topic: "adobe-express" }, select: { question: true, displayOrder: true } });
    let order = have.reduce((max, faq) => Math.max(max, faq.displayOrder), 0);
    for (const faq of EXPRESS_FAQS) {
      if (have.some((row) => row.question === faq.question)) continue;
      order += 10;
      await prisma.faq.create({ data: { ...faq, topic: "adobe-express", displayOrder: order } });
      notes.push(`/adobe-express: ${faq.question}`);
    }
    return notes.join("; ") || "nothing to change";
  },
};
