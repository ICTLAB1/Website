import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Prompt 27, part E3: the Windows Server version guide, and two FAQs added to existing pages. Each is added only while it is
 * absent, so a rerun, or an answer an administrator has edited, is left alone. No price or product fact is changed.
 */
const POST_SLUGS = ["windows-server-2019-vs-2022-vs-2025-which-to-buy"];

const PRODUCT_FAQS: Array<{ product: string; question: string; answer: string }> = [
  {
    product: "microsoft-office-home-2024",
    question: "Is Office Home 2024 a one-time purchase or a lifetime licence?",
    answer:
      "Office Home 2024 is a one-time purchase for one PC or Mac, for personal use: you pay once for this version instead of subscribing. People often search for it as a lifetime licence, but Microsoft's own term is one-time purchase. A company that needs managed accounts should look at Microsoft 365 Business or Office LTSC instead. We quote Office Home 2024 on request with a GST invoice.",
  },
];

const BLOG_FAQS: Array<{ slug: string; question: string; answer: string }> = [
  {
    slug: "what-is-microsoft-365-plans-apps-price-india",
    question: "What do M365 and MS 365 mean?",
    answer:
      "M365 and MS 365 are shorthand for Microsoft 365, the subscription that bundles the Office apps, email, Teams and cloud storage. They are not separate products. See our Microsoft 365 page for the plans we quote, with a GST invoice.",
  },
];

export const keywordsE3Faqs: ContentMigration = {
  id: "2026-12-keywords-e3-faqs",
  describe: "the Windows Server version guide and two added FAQs",

  async apply(prisma) {
    const notes: string[] = [];
    const now = new Date();

    for (const post of SEO_POSTS.filter((entry) => POST_SLUGS.includes(entry.slug))) {
      if (!(await prisma.blogPost.findUnique({ where: { slug: post.slug }, select: { id: true } }))) {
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
            publishedAt: now,
          },
        });
        notes.push(`/blog/${post.slug}`);
      }
      const topic = `blog:${post.slug}`;
      if ((await prisma.faq.count({ where: { topic } })) === 0) {
        await prisma.faq.createMany({ data: post.faqs.map((faq, index) => ({ ...faq, topic, displayOrder: (index + 1) * 10 })) });
      }
    }

    for (const entry of PRODUCT_FAQS) {
      const product = await prisma.product.findUnique({ where: { slug: entry.product }, select: { id: true } });
      if (!product) continue;
      if (await prisma.faq.findFirst({ where: { productId: product.id, question: entry.question }, select: { id: true } })) continue;
      await prisma.faq.create({ data: { productId: product.id, question: entry.question, answer: entry.answer, displayOrder: 5 } });
      notes.push(`FAQ on ${entry.product}`);
    }

    for (const entry of BLOG_FAQS) {
      const topic = `blog:${entry.slug}`;
      if (await prisma.faq.findFirst({ where: { topic, question: entry.question }, select: { id: true } })) continue;
      await prisma.faq.create({ data: { topic, question: entry.question, answer: entry.answer, displayOrder: 5 } });
      notes.push(`FAQ on /blog/${entry.slug}`);
    }

    return notes.join("; ") || "nothing to add";
  },
};
