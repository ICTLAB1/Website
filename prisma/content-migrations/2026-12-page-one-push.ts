import type { ContentMigration } from "./types";

/**
 * Titles, descriptions and headings for the pages sitting at positions 11-18 on Google (Prompt 26, part C).
 *
 * Three articles get a new heading that carries the search phrase, and the two landing pages that live in the page
 * editor (/adobe-photoshop and /zoho-crm) get a new title, description and hero heading. The product pages and the
 * articles' search-result titles are in code, not here.
 *
 * Applied by slug and safe to run twice: it sets the same values each time. Prices appear nowhere in this copy.
 */

export const POST_HEADINGS: Record<string, string> = {
  "autocad-subscription-price-in-india": "AutoCAD Price in India: Subscription Price and Plans Explained",
  "adobe-premiere-pro-price-in-india": "Adobe Premiere Pro Subscription Price in India for Business",
  "what-is-microsoft-365-plans-apps-price-india": "What Is Microsoft 365? Plans, Apps and Office 365 License Price in India",
};

export const LANDING_PAGES: Record<string, { title: string; description: string; headline: string }> = {
  "adobe-photoshop": {
    title: "Photoshop Price in India – Adobe for Teams",
    description:
      "Adobe Photoshop price in India for teams: named-user licences with reassignable seats, supplied with a GST invoice and a written quote from TechZoid.",
    headline: "Adobe Photoshop price in India for teams",
  },
  "zoho-crm": {
    title: "Zoho CRM Price India – Editions & Setup",
    description:
      "Zoho CRM price in India: editions, per-user pricing, setup and data import for sales teams, supplied with a GST invoice and a written quote from TechZoid.",
    headline: "Zoho CRM price in India, sized to your sales process",
  },
};

export const pageOnePush: ContentMigration = {
  id: "2026-12-page-one-push",
  describe: "new headings for three articles and new title, description and heading for the Photoshop and Zoho CRM pages",

  async apply(prisma) {
    let posts = 0;
    for (const [slug, title] of Object.entries(POST_HEADINGS)) {
      const result = await prisma.blogPost.updateMany({ where: { slug, deletedAt: null, NOT: { title } }, data: { title } });
      posts += result.count;
    }

    let pages = 0;
    let heroes = 0;
    for (const [slug, edit] of Object.entries(LANDING_PAGES)) {
      const page = await prisma.page.findUnique({ where: { slug }, select: { id: true, title: true, description: true } });
      if (!page) continue;
      if (page.title !== edit.title || page.description !== edit.description) {
        await prisma.page.update({ where: { id: page.id }, data: { title: edit.title, description: edit.description } });
        pages += 1;
      }
      const hero = await prisma.pageSection.findFirst({ where: { pageId: page.id, type: "HERO" }, orderBy: { displayOrder: "asc" } });
      const data = hero?.data as Record<string, unknown> | null | undefined;
      if (hero && data && data.headline !== edit.headline) {
        await prisma.pageSection.update({ where: { id: hero.id }, data: { data: { ...data, headline: edit.headline } as object } });
        heroes += 1;
      }
    }

    return `${posts} article heading(s), ${pages} page title/description pair(s) and ${heroes} hero heading(s) updated.`;
  },
};
