import type { ContentMigration } from "./types";

/**
 * Body copy for the pages that lost search clicks in the second half of December 2026 (the AutoCAD price article,
 * Office LTSC Standard and Professional Plus, Windows 11 Pro and the price list).
 *
 * Titles and headings are not touched here: they are frozen for four weeks (see docs/seo/title-freeze.md).
 *
 * 1. **The AutoCAD price article** gets three questions that use the words people typed into Google ("autocad
 *    subscription price", older versions such as AutoCAD 2023, where to buy). Its figures are price tokens, resolved
 *    from the catalogue when the page renders. The article is saved again so its "Last reviewed" date says today.
 * 2. **The home page's "Popular licences & prices" block** links the four pages it did not yet name.
 *
 * Safe to run twice: a question is added only while it is absent, and a link only while its address is absent.
 */
const SLUG = "autocad-subscription-price-in-india";

const FAQS: Array<{ question: string; answer: string }> = [
  {
    question: "What is the AutoCAD subscription price?",
    answer:
      "The 1-year AutoCAD subscription for one named user is {{price:autocad}} per year excluding GST, or {{gst:autocad}} with 18% GST. AutoCAD is sold as a subscription, not a one-time purchase, and the subscription includes the industry toolsets. A written quotation fixes the price.",
  },
  {
    question: "Can I still buy an older AutoCAD, such as AutoCAD 2023, and what does it cost?",
    answer:
      "TechZoid does not sell old versions separately. Autodesk sells AutoCAD as a subscription, and an active subscription ({{price:autocad}} per user per year excluding GST) lets you use certain earlier releases as well as the current one. Our guide to [AutoCAD lifetime licences and older versions](/blog/autocad-lifetime-licence-or-older-version) explains how many versions and where to get them, using Autodesk's own pages.",
  },
  {
    question: "Where can I buy AutoCAD in India with a GST invoice?",
    answer:
      "From TechZoid, an Autodesk reseller. Ask for a written quotation with the number of users you need, and we supply the subscription with a GST invoice and handle the renewals. See the [AutoCAD product page](/products/autocad) for the price and what the subscription includes.",
  },
];

const HOME_HEADING = "Popular licences & prices";
const HOME_LINKS = [
  { href: "/blog/autocad-subscription-price-in-india", label: "AutoCAD subscription price in India", description: "The yearly price, what it includes and how GST is added." },
  { href: "/products/microsoft-office-ltsc-standard-2024", label: "Office LTSC Standard 2024", description: "One-time Office for organisations, quoted on request." },
  { href: "/products/windows-11-pro-upgrade", label: "Windows 11 Pro licence price", description: "The Upgrade licence per device, or a full licence on request." },
  { href: "/price-list", label: "Software price list", description: "Every product with its annual price in rupees, excluding GST." },
];

export const searchRecovery: ContentMigration = {
  id: "2026-12-search-recovery",
  describe: "AutoCAD article questions from real searches and its review date; four more links in the home page's popular-prices block",

  async apply(prisma) {
    const notes: string[] = [];

    // 1. The AutoCAD price article -------------------------------------------------
    const post = await prisma.blogPost.findUnique({ where: { slug: SLUG }, select: { id: true } });
    if (!post) {
      notes.push("AutoCAD article not found");
    } else {
      const topic = `blog:${SLUG}`;
      const existing = await prisma.faq.findMany({ where: { topic }, select: { question: true, displayOrder: true } });
      const have = new Set(existing.map((row) => row.question));
      const fresh = FAQS.filter((item) => !have.has(item.question));
      if (fresh.length > 0) {
        const last = existing.reduce((max, row) => Math.max(max, row.displayOrder), 0);
        await prisma.faq.createMany({
          data: fresh.map((item, index) => ({ question: item.question, answer: item.answer, topic, displayOrder: last + (index + 1) * 10 })),
        });
        // The article changed, so the visible "Last reviewed" date and its dateModified say so.
        await prisma.blogPost.update({ where: { id: post.id }, data: { updatedAt: new Date() } });
        notes.push(`AutoCAD article: ${fresh.length} question(s) added`);
      }
    }

    // 2. The home page's popular-prices block --------------------------------------
    const home = await prisma.page.findUnique({ where: { slug: "" }, select: { id: true } });
    if (!home) {
      notes.push("home page not found");
    } else {
      const sections = await prisma.pageSection.findMany({ where: { pageId: home.id }, select: { id: true, data: true } });
      const block = sections.find((section) => (section.data as { heading?: string }).heading === HOME_HEADING);
      if (!block) {
        notes.push("home: popular-prices block not found");
      } else {
        const data = block.data as { items?: Array<{ href: string; label: string; description?: string }> };
        const items = data.items ?? [];
        const missing = HOME_LINKS.filter((link) => !items.some((item) => item.href === link.href));
        if (missing.length > 0) {
          await prisma.pageSection.update({ where: { id: block.id }, data: { data: { ...data, items: [...items, ...missing] } as never } });
          notes.push(`home: ${missing.length} link(s) added`);
        }
      }
    }

    return notes.length > 0 ? notes.join("; ") : "nothing to change";
  },
};
