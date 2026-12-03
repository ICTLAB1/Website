import type { ContentMigration } from "./types";

/**
 * Meta descriptions for the two Autodesk Construction Cloud pages.
 *
 * Both were in range but said little. The landing page's own description
 * (modules, per-user licensing) was cut short and padded with a generic line,
 * so the search result lost "model coordination and field checklists"; the
 * product page's was assembled from a template and said nothing about what the
 * product does. Each now says what its page is for, and the two are different:
 * the landing page is about how it is licensed and who needs a seat, the product
 * page about what it does. Both say India, GST invoice and the call to action,
 * and both are 150-160 characters.
 *
 * Changed only while the text is still the one this replaces (the landing page)
 * or empty (the product's authored description), so anything written in the
 * admin panel is left alone. Idempotent. No URL, title or price is touched.
 */
const LANDING_FROM =
  "Autodesk Construction Cloud: common data environment, issue and RFI tracking, model coordination and field checklists, licensed per user across Docs and Build.";
const LANDING_TO =
  "Autodesk Construction Cloud licensing in India: how Docs and Build are licensed per user and who on the project team needs one. GST invoice. Get a quote today.";
const PRODUCT_TO =
  "Autodesk Construction Cloud for construction teams: document control, RFIs and model coordination. Supplied in India with a GST invoice. Get a quote today.";

export const constructionCloudDescriptions: ContentMigration = {
  id: "2026-12-construction-cloud-descriptions",
  describe: "give the two Autodesk Construction Cloud pages specific, distinct meta descriptions",

  async apply(prisma) {
    const notes: string[] = [];

    const page = await prisma.page.findUnique({ where: { slug: "autodesk-construction-cloud" }, select: { id: true, description: true } });
    if (page?.description === LANDING_FROM) {
      await prisma.page.update({ where: { id: page.id }, data: { description: LANDING_TO } });
      notes.push("landing page description");
    }

    const product = await prisma.product.findUnique({ where: { slug: "autodesk-construction-cloud" }, select: { id: true, seoDescription: true } });
    if (product && !product.seoDescription?.trim()) {
      await prisma.product.update({ where: { id: product.id }, data: { seoDescription: PRODUCT_TO } });
      notes.push("product page description");
    }

    return notes.length > 0 ? notes.join("; ") : "nothing to do";
  },
};
