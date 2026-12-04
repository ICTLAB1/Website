import type { ContentMigration } from "./types";

/**
 * Internal links and one profile, for the December 2026 ranking push.
 *
 * 1. **Home page: "Popular licences & prices".** One short block of descriptive links,
 *    shown straight under "Popular products" (the route places it), so the home page points at each dedicated product
 *    page by the words people search for ("AutoCAD price in India") instead of leaving
 *    Google to choose the home page for those searches.
 * 2. **The Delhi NCR page** links to the three new local pages, and the footer links to
 *    each (after "Delhi NCR"), so none is an orphan.
 * 3. **Trustpilot** is added to the organisation's profile links (`sameAs`), the one
 *    profile the owner supplied that was not already listed.
 *
 * Idempotent, and it touches nothing an administrator has changed: a block is added only
 * while its heading is absent, a link only while its address is absent from that menu, and
 * the profile only while it is missing from the list.
 */

const POPULAR = {
  eyebrow: "Prices",
  heading: "Popular licences & prices",
  description: "The product pages people look for by name, each with its price by term and a quotation form.",
  layout: "cards" as const,
  items: [
    { href: "/products/microsoft-365-business-standard", label: "Microsoft 365 Business Standard price", description: "Desktop Office apps, email and Teams, up to 300 seats." },
    { href: "/products/microsoft-365-business-basic", label: "Microsoft 365 Business Basic price", description: "Web and mobile Office, email, Teams and OneDrive." },
    { href: "/products/autocad", label: "AutoCAD price in India", description: "2D drafting and 3D design, with the industry toolsets." },
    { href: "/products/revit", label: "Revit price in India", description: "BIM modelling for architecture, structure and services." },
    { href: "/products/adobe-creative-cloud-all-apps-teams", label: "Adobe Creative Cloud price for teams", description: "The full Adobe app set per named user." },
    { href: "/products/adobe-acrobat-pro-teams", label: "Adobe Acrobat Pro price", description: "Redaction, comparison, forms and e-signature." },
    { href: "/products/microsoft-office-ltsc-professional-plus-2024", label: "Office LTSC 2024 price", description: "One-time Office for machines that stay offline." },
  ],
};

const LOCAL_LINKS = {
  heading: "Delhi NCR pages by brand",
  description: "The same office and the same team, with a page for each publisher.",
  layout: "cards" as const,
  items: [
    { href: "/microsoft-partner-delhi", label: "Microsoft partner in Delhi", description: "Microsoft 365, Office and Windows for Delhi businesses." },
    { href: "/autodesk-reseller-delhi", label: "Autodesk reseller in Delhi", description: "AutoCAD, Revit and Civil 3D for architects and engineers." },
    { href: "/adobe-reseller-delhi", label: "Adobe reseller in Delhi", description: "Creative Cloud and Acrobat for agencies and print teams." },
  ],
};

const FOOTER_LINKS = [
  { label: "Microsoft partner Delhi", href: "/microsoft-partner-delhi" },
  { label: "Autodesk reseller Delhi", href: "/autodesk-reseller-delhi" },
  { label: "Adobe reseller Delhi", href: "/adobe-reseller-delhi" },
];

const TRUSTPILOT = "https://www.trustpilot.com/review/techzoidtechnologies.com";

export const rankingLinks: ContentMigration = {
  id: "2026-12-ranking-links",
  describe: "home 'Popular licences & prices' block, links to the three Delhi pages, Trustpilot in the profile links",

  async apply(prisma) {
    const notes: string[] = [];

    // 1. The home page -------------------------------------------------------------
    const home = await prisma.page.findUnique({ where: { slug: "" }, select: { id: true } });
    if (home) {
      const sections = await prisma.pageSection.findMany({
        where: { pageId: home.id },
        orderBy: { displayOrder: "asc" },
        select: { id: true, type: true, displayOrder: true, data: true },
      });
      const present = sections.some((section) => (section.data as { heading?: string }).heading === POPULAR.heading);
      if (!present) {
        /*
         * At the END of the page, never in the middle. The home route picks its blocks by
         * position ("the product grid at index 4", "the link list at index 7"), so inserting
         * one mid-page shifts every block after it and silently drops those whose type no
         * longer matches. The route finds this block by its heading and renders it straight
         * after "Popular products".
         */
        const last = sections.reduce((max, section) => Math.max(max, section.displayOrder), 0);
        await prisma.pageSection.create({ data: { pageId: home.id, type: "LINK_LIST", displayOrder: last + 1, visible: true, data: POPULAR as never } });
        notes.push("home: popular licences block");
      }
    } else {
      notes.push("home page not found");
    }

    // 2. The Delhi NCR page and the footer -----------------------------------------
    const delhi = await prisma.page.findUnique({ where: { slug: "software-licensing-company-delhi" }, select: { id: true } });
    if (delhi) {
      const sections = await prisma.pageSection.findMany({ where: { pageId: delhi.id }, select: { data: true, displayOrder: true, type: true } });
      if (!sections.some((section) => (section.data as { heading?: string }).heading === LOCAL_LINKS.heading)) {
        // Before the closing call to action, which is the last block.
        const last = sections.reduce((max, section) => Math.max(max, section.displayOrder), 0);
        const closing = sections.find((section) => section.type === "CTA_BANNER");
        const at = closing ? closing.displayOrder : last + 10;
        await prisma.pageSection.updateMany({ where: { pageId: delhi.id, displayOrder: { gte: at } }, data: { displayOrder: { increment: 1 } } });
        await prisma.pageSection.create({ data: { pageId: delhi.id, type: "LINK_LIST", displayOrder: at, visible: true, data: LOCAL_LINKS as never } });
        notes.push("Delhi page: links to the three local pages");
      }
    }

    const company = await prisma.navigationItem.findFirst({ where: { menu: "FOOTER", parentId: null, label: "Company" }, select: { id: true } });
    if (company) {
      const anchor = await prisma.navigationItem.findFirst({
        where: { parentId: company.id, href: "/software-licensing-company-delhi" },
        select: { displayOrder: true },
      });
      let order = (anchor?.displayOrder ?? 100) + 1;
      let added = 0;
      for (const link of FOOTER_LINKS) {
        if (await prisma.navigationItem.findFirst({ where: { menu: "FOOTER", href: link.href }, select: { id: true } })) continue;
        await prisma.navigationItem.updateMany({ where: { parentId: company.id, displayOrder: { gte: order } }, data: { displayOrder: { increment: 1 } } });
        await prisma.navigationItem.create({ data: { menu: "FOOTER", parentId: company.id, label: link.label, href: link.href, displayOrder: order, visible: true } });
        order += 1;
        added += 1;
      }
      if (added > 0) notes.push(`${added} footer link(s)`);
    }

    // 3. Trustpilot in the profile links ------------------------------------------
    const settings = await prisma.siteSettings.findUnique({ where: { id: "singleton" }, select: { profileUrls: true } });
    if (settings) {
      const current = settings.profileUrls ?? "";
      if (!current.split(/[\r\n]+/).some((line) => line.trim() === TRUSTPILOT)) {
        await prisma.siteSettings.update({ where: { id: "singleton" }, data: { profileUrls: [current.trim(), TRUSTPILOT].filter(Boolean).join("\n") } });
        notes.push("Trustpilot added to profile links");
      }
    }

    return notes.length > 0 ? notes.join("; ") : "nothing to do";
  },
};
