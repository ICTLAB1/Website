import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * The three "reseller in India" pages and their three buyer guides (December 2026).
 *
 * - The guides are created while their addresses are free, with their FAQs.
 * - Each page is linked from the header menu (in its brand's column of Products) and from the footer's
 *   Software column.
 *
 * Idempotent: a post is created only while its address is free, FAQs only while it has none, and a link only
 * while its address is missing from the column it belongs to.
 */
const GUIDES = [
  "how-to-choose-an-autodesk-reseller-in-india",
  "how-to-choose-a-microsoft-365-partner-in-india",
  "how-to-choose-a-google-workspace-reseller-in-india",
];

const LINKS = [
  { columnHref: "/autodesk", label: "Autodesk reseller in India", href: "/autodesk-reseller-india", header: 70, footer: 41 },
  { columnHref: "/microsoft", label: "Microsoft 365 partner in India", href: "/microsoft-365-partner-india", header: 70, footer: 42 },
  { columnHref: "/google-workspace", label: "Google Workspace reseller in India", href: "/google-workspace-reseller-india", header: 60, footer: 43 },
];

export const resellerIndiaLinks: ContentMigration = {
  id: "2026-12-reseller-india-links",
  describe: "publish the three reseller guides and link the three reseller pages from the header and footer",

  async apply(prisma) {
    const notes: string[] = [];
    const now = new Date();

    for (const post of SEO_POSTS.filter((entry) => GUIDES.includes(entry.slug))) {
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

    const footerColumn = await prisma.navigationItem.findFirst({ where: { menu: "FOOTER", parentId: null, label: "Software" }, select: { id: true } });
    let linked = 0;
    for (const link of LINKS) {
      // The header column is the item for the brand's hub that has links of its own under Products.
      const columns = await prisma.navigationItem.findMany({
        where: { menu: "HEADER", href: link.columnHref, parentId: { not: null } },
        select: { id: true, _count: { select: { children: true } } },
      });
      const column = columns.find((entry) => entry._count.children > 0) ?? columns[0];
      if (column) {
        const there = await prisma.navigationItem.findFirst({ where: { menu: "HEADER", parentId: column.id, href: link.href }, select: { id: true } });
        if (!there) {
          await prisma.navigationItem.create({
            data: { menu: "HEADER", parentId: column.id, label: link.label, href: link.href, displayOrder: link.header, visible: true },
          });
          linked += 1;
        }
      }
      if (footerColumn) {
        const there = await prisma.navigationItem.findFirst({ where: { menu: "FOOTER", parentId: footerColumn.id, href: link.href }, select: { id: true } });
        if (!there) {
          await prisma.navigationItem.create({
            data: { menu: "FOOTER", parentId: footerColumn.id, label: link.label, href: link.href, displayOrder: link.footer, visible: true },
          });
          linked += 1;
        }
      }
    }
    if (linked > 0) notes.push(`${linked} menu link(s) added`);
    return notes.join("; ") || "nothing to change";
  },
};
