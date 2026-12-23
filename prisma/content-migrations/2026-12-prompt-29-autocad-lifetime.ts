import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Prompt 29, part H3: one new article, "Can you buy AutoCAD with a lifetime licence or an older version?".
 *
 * Facts come from Autodesk's previous-versions and education pages as given in the Autodesk facts pack: Autodesk sells
 * subscriptions (and Flex), not new perpetual licences; previous version rights; the download routes; the seat rule.
 * No price is used. Created only while its address is free, and its questions are added only while it has none.
 */
const ARTICLE = "autocad-lifetime-licence-or-older-version";

export const prompt29AutocadLifetime: ContentMigration = {
  id: "2026-12-prompt-29-autocad-lifetime",
  describe: "article on AutoCAD lifetime licences and older versions",

  async apply(prisma) {
    const notes: string[] = [];
    for (const post of SEO_POSTS.filter((entry) => entry.slug === ARTICLE)) {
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
    return notes.length > 0 ? notes.join("; ") : "nothing to do";
  },
};
