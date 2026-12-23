import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Prompt 29, part H4: three Autodesk articles from the Autodesk facts pack.
 *
 * CAD vs CAM (Autodesk's CAD/CAM page), 3D design software compared (its 3D modelling page) and what an AutoCAD
 * subscription includes (its included-toolsets page). Own words, a plain Sources line in each, no prices.
 * Each is created only while its address is free, and its questions only while it has none.
 */
const ARTICLES = [
  "best-cad-cam-software-india-manufacturers",
  "3d-design-software-compared",
  "autocad-subscription-toolsets-included",
];

export const prompt29AutodeskArticles: ContentMigration = {
  id: "2026-12-prompt-29-autodesk-articles",
  describe: "three Autodesk articles: CAD vs CAM, 3D design software compared, AutoCAD toolsets",

  async apply(prisma) {
    const notes: string[] = [];
    for (const post of SEO_POSTS.filter((entry) => ARTICLES.includes(entry.slug))) {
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
