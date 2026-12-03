import type { ContentMigration } from "./types";

/**
 * `/autodesk-construction-cloud` and `/products/autodesk-construction-cloud` had
 * the same title, "Autodesk Construction Cloud Price in India", so two of this
 * site's pages competed for one search. The product page keeps "Price in India"
 * (it is the page with the price); the landing page, which explains the
 * modules and how they are licensed, now says so.
 *
 * Changed only while the landing page still has the exact old title, so a title
 * edited in the admin panel is left alone. Idempotent. No URL changes.
 */
const FROM = "Autodesk Construction Cloud Price in India";
const TO = "Autodesk Construction Cloud Licensing in India";

export const constructionCloudTitle: ContentMigration = {
  id: "2026-12-construction-cloud-title",
  describe: "give the Autodesk Construction Cloud landing page a title of its own, distinct from the product page",

  async apply(prisma) {
    const page = await prisma.page.findUnique({ where: { slug: "autodesk-construction-cloud" }, select: { id: true, title: true } });
    if (!page) return "/autodesk-construction-cloud not found";
    if (page.title !== FROM) return page.title === TO ? "already retitled" : "title was edited by hand; left alone";
    await prisma.page.update({ where: { id: page.id }, data: { title: TO } });
    return "landing page retitled";
  },
};
