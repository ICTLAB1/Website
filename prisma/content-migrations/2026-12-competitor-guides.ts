import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Ten long guides written for searches that competitors win (prompt 15, part C). Their text lives in
 * `content/seo/blog-*.json`. Idempotent: an article is created only while its address is free, and its
 * FAQs are added only while the article has none, so an edit made in the admin panel is never overwritten.
 */
const SLUGS = [
  "what-is-business-email-hosting-india",
  "zoho-mail-price-plans-and-setup-india",
  "adobe-creative-cloud-subscription-plans-for-business-india",
  "best-video-editing-software-for-business-india",
  "what-is-cad-software-types-and-uses-india",
  "maya-vs-3ds-max-which-autodesk-tool-to-buy",
  "windows-10-end-of-support-upgrade-to-windows-11-pro-india",
  "microsoft-365-basic-vs-business-basic-vs-personal-vs-family",
  "business-laptop-buying-guide-india",
  "how-to-choose-business-firewall-hardware-india",
];

export const competitorGuides: ContentMigration = {
  id: "2026-12-competitor-guides",
  describe: "ten new guide articles for competitor-won searches",

  async apply(prisma) {
    const notes: string[] = [];
    const now = new Date();
    for (const post of SEO_POSTS.filter((entry) => SLUGS.includes(entry.slug))) {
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
            publishedAt: now,
          },
        });
        notes.push(`/blog/${post.slug} published`);
      }
      const topic = `blog:${post.slug}`;
      if ((await prisma.faq.count({ where: { topic } })) === 0) {
        await prisma.faq.createMany({ data: post.faqs.map((faq, index) => ({ ...faq, topic, displayOrder: (index + 1) * 10 })) });
      }
    }
    return notes.join("; ") || "nothing to change";
  },
};
