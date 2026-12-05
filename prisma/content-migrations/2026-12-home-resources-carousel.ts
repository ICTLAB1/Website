import type { ContentMigration } from "./types";

/**
 * The home page's articles block becomes a picture carousel of the latest eight articles.
 *
 * It was three text-only cards under "Licensing and procurement guidance". Only that
 * original block is changed, and only while it is still as seeded (same heading, limit 3), so
 * an administrator's own edit is never overwritten.
 */
const OLD_HEADING = "Licensing and procurement guidance";

export const homeResourcesCarousel: ContentMigration = {
  id: "2026-12-home-resources-carousel",
  describe: "home page: latest articles as a picture carousel",

  async apply(prisma) {
    const home = await prisma.page.findUnique({ where: { slug: "" }, select: { id: true } });
    if (!home) return "no home page; nothing changed";
    const sections = await prisma.pageSection.findMany({
      where: { pageId: home.id, type: "COLLECTION_GRID" },
      select: { id: true, data: true },
    });
    const target = sections.find((section) => {
      const data = section.data as { kind?: string; heading?: string; limit?: number };
      return data.kind === "posts" && data.heading === OLD_HEADING && data.limit === 3;
    });
    if (!target) return "the home articles block was already changed; nothing changed";
    await prisma.pageSection.update({
      where: { id: target.id },
      data: {
        data: {
          kind: "posts",
          limit: 8,
          layout: "carousel",
          eyebrow: "Resources",
          heading: "Explore resources",
          description:
            "Practical guides on Microsoft, Adobe and Autodesk licensing, cloud, security and buying software for your business.",
          action: { href: "/blog", label: "Explore all articles" },
        },
      },
    });
    return "home articles block is now an eight-article picture carousel";
  },
};
