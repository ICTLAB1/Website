import type { ContentMigration } from "./types";
import { HUB_COPY } from "./hub-reseller-copy.data";

/**
 * The three brand hubs (/microsoft, /adobe, /autodesk), tuned for "<brand> reseller in
 * India" searches. They already exist and are what the site's internal links point at for
 * that wording, so they are improved rather than duplicated.
 *
 * Each gets: a title and description naming "Reseller in India" with the brand's own
 * confirmed designation where there is one, an H1 in the same form, a "Why buy <brand>
 * from a reseller in India" section right after the opening paragraph, and six buyer
 * questions as FAQs. (The page renders them with FAQPage markup.)
 *
 * The FAQs go under a topic of the page's own, not onto the brand: a brand's FAQs show on
 * every one of its product pages, and these are about buying through a reseller, not
 * about any one product.
 *
 * Titles and H1s say "Authorised <brand> Reseller in India", as the owner asked; the body copy
 * states partner status only through the
 * confirmed badges (see `lib/brand-partner`), so the copy says "Solutions Partner" or
 * "Certified Reseller" where the badge does, and nothing where there is none.
 *
 * Idempotent, and respectful of admin-panel edits: the title, description and headline are
 * replaced only while they are still the exact text below, a section is added only while
 * its heading is absent, and FAQs only while the page has no topic of its own.
 */

const OLD: Record<string, { title: string; headline: string }> = {
  microsoft: {
    title: "Microsoft Products & Enterprise Solutions",
    headline: "Microsoft licensing, advised before it is sold",
  },
  adobe: {
    title: "Adobe Reseller in India: Creative Cloud & Acrobat",
    headline: "Adobe licensing that follows the role, not the machine",
  },
  autodesk: {
    title: "Autodesk Reseller in India: AutoCAD, Revit & More",
    headline: "Autodesk licensing after the named-user transition",
  },
};

export const resellerHubs: ContentMigration = {
  id: "2026-12-reseller-hubs",
  describe: "retitle the Microsoft, Adobe and Autodesk hubs for 'reseller in India', add a why-buy section and six FAQs to each",

  async apply(prisma) {
    const notes: string[] = [];

    for (const hub of HUB_COPY) {
      const old = OLD[hub.slug]!;
      const page = await prisma.page.findUnique({
        where: { slug: hub.slug },
        select: { id: true, title: true, faqTopic: true },
      });
      if (!page) {
        notes.push(`/${hub.slug} missing`);
        continue;
      }

      if (page.title === old.title) {
        await prisma.page.update({ where: { id: page.id }, data: { title: hub.title, description: hub.description } });
        notes.push(`/${hub.slug} retitled`);
      }

      const sections = await prisma.pageSection.findMany({
        where: { pageId: page.id },
        orderBy: { displayOrder: "asc" },
        select: { id: true, type: true, data: true },
      });

      const hero = sections.find((section) => section.type === "HERO");
      if (hero && (hero.data as { headline?: string }).headline === old.headline) {
        await prisma.pageSection.update({
          where: { id: hero.id },
          data: { data: { ...(hero.data as object), headline: hub.headline } },
        });
        notes.push(`/${hub.slug} headline`);
      }

      const has = sections.some((section) => (section.data as { heading?: string }).heading === hub.whyHeading);
      if (!has) {
        await prisma.pageSection.create({
          data: {
            pageId: page.id,
            type: "RICH_TEXT",
            // After the opening paragraph at order 20, before the cards at 30.
            displayOrder: 25,
            visible: true,
            data: { heading: hub.whyHeading, markdown: hub.whyMarkdown } as never,
          },
        });
        notes.push(`/${hub.slug}: why-buy section`);
      }

      if (!page.faqTopic) {
        const topic = `hub:${hub.slug}`;
        if ((await prisma.faq.count({ where: { topic } })) === 0) {
          await prisma.faq.createMany({
            data: hub.faqs.map((faq, index) => ({ question: faq.question, answer: faq.answer, topic, displayOrder: (index + 1) * 10 })),
          });
        }
        await prisma.page.update({ where: { id: page.id }, data: { faqTopic: topic } });
        notes.push(`/${hub.slug}: ${hub.faqs.length} FAQs`);
      }
    }

    return notes.length > 0 ? notes.join("; ") : "nothing to do";
  },
};
