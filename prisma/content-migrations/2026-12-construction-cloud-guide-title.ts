import type { ContentMigration } from "./types";

/**
 * The Autodesk Construction Cloud landing page is titled as a guide, so it and the
 * product page ("Autodesk Construction Cloud – Price & Licence") are plainly different
 * pages in a search result: one explains the platform, the other has the price.
 *
 * Changed only while the title is the one `2026-12-construction-cloud-title` set, so
 * a title edited in the admin panel is left alone. Idempotent. No URL changes.
 */
const FROM = "Autodesk Construction Cloud Licensing in India";
const TO = "Autodesk Construction Cloud Guide – Docs & Build";

export const constructionCloudGuideTitle: ContentMigration = {
  id: "2026-12-construction-cloud-guide-title",
  describe: "title the Autodesk Construction Cloud landing page as a guide",

  async apply(prisma) {
    const page = await prisma.page.findUnique({ where: { slug: "autodesk-construction-cloud" }, select: { id: true, title: true } });
    if (!page) return "/autodesk-construction-cloud not found";
    if (page.title !== FROM) return page.title === TO ? "already retitled" : "title was edited by hand; left alone";
    await prisma.page.update({ where: { id: page.id }, data: { title: TO } });
    return "landing page retitled";
  },
};
