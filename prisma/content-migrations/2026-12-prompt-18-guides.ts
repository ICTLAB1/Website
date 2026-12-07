import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Four buying guides (December 2026), and the links to them from articles that already exist.
 * Their text lives in `content/seo/blog-*.json`.
 *
 * Idempotent, and it never overwrites an administrator's work: an article is created only while its
 * address is free, its FAQs are added only while it has none, and a link is appended to an existing
 * article only while that article does not already point at the guide.
 */
const SLUGS = [
  "best-architecture-software-india",
  "adobe-premiere-pro-price-in-india",
  "teams-vs-google-meet-vs-zoom-for-business",
  "best-hp-business-laptops-india",
];

/** Existing article -> the guides it should point to, each with the sentence that explains why. */
const INBOUND: Record<string, Array<{ slug: string; label: string; why: string }>> = {
  "revit-vs-autocad": [{ slug: "best-architecture-software-india", label: "Best architecture software in India", why: "which toolset suits which kind of practice." }],
  "best-cad-software-india": [{ slug: "best-architecture-software-india", label: "Best architecture software in India", why: "the same products matched to architecture practices." }],
  "autodesk-aec-collection-explained": [{ slug: "best-architecture-software-india", label: "Best architecture software in India", why: "when the collection pays off for an architecture firm." }],
  "best-video-editing-software-for-business-india": [{ slug: "adobe-premiere-pro-price-in-india", label: "Adobe Premiere Pro price in India", why: "what Premiere Pro costs a business and when All Apps is better value." }],
  "adobe-creative-cloud-price-in-india": [{ slug: "adobe-premiere-pro-price-in-india", label: "Adobe Premiere Pro price in India", why: "the single-app question for video teams." }],
  "adobe-creative-cloud-subscription-plans-for-business-india": [{ slug: "adobe-premiere-pro-price-in-india", label: "Adobe Premiere Pro price in India", why: "Premiere Pro for Teams against All Apps." }],
  "microsoft-365-versus-google-workspace-for-indian-smes": [{ slug: "teams-vs-google-meet-vs-zoom-for-business", label: "Teams vs Google Meet vs Zoom for business", why: "the meetings side of the choice." }],
  "microsoft-365-business-basic-vs-standard-vs-premium": [{ slug: "teams-vs-google-meet-vs-zoom-for-business", label: "Teams vs Google Meet vs Zoom for business", why: "what Teams includes on each plan." }],
  "what-is-microsoft-365-plans-apps-price-india": [{ slug: "teams-vs-google-meet-vs-zoom-for-business", label: "Teams vs Google Meet vs Zoom for business", why: "meeting limits and recording by plan." }],
  "business-laptop-buying-guide-india": [{ slug: "best-hp-business-laptops-india", label: "Best HP business laptops in India", why: "the HP notebooks we list, compared by role." }],
  "windows-10-end-of-support-upgrade-to-windows-11-pro-india": [{ slug: "best-hp-business-laptops-india", label: "Best HP business laptops in India", why: "new notebooks and the Windows licence to plan for." }],
  "windows-11-pro-upgrade-licence-price-in-india": [{ slug: "best-hp-business-laptops-india", label: "Best HP business laptops in India", why: "notebooks that ship without Windows." }],
};

export const prompt18Guides: ContentMigration = {
  id: "2026-12-prompt-18-guides",
  describe: "four buying guides and the links to them from existing articles",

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

    let linked = 0;
    for (const [slug, links] of Object.entries(INBOUND)) {
      const article = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true, body: true } });
      if (!article) continue;
      const missing = links.filter((link) => !article.body.includes(`/blog/${link.slug}`));
      if (missing.length === 0) continue;
      const lines = missing.map((link) => `- [${link.label}](/blog/${link.slug}): ${link.why}`).join("\n");
      await prisma.blogPost.update({ where: { id: article.id }, data: { body: `${article.body.trimEnd()}\n\n## Related reading\n\n${lines}\n` } });
      linked += missing.length;
    }
    if (linked > 0) notes.push(`${linked} link(s) added to existing articles`);

    return notes.join("; ") || "nothing to change";
  },
};
