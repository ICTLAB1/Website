import type { ContentMigration } from "./types";

/**
 * Links the new ZoidFlow CRM page (/crm) from the main menu and the footer, so it is on every page, the homepage included.
 *
 * Idempotent: each link is added only while that address is missing from its menu.
 */
export const crmPageNav: ContentMigration = {
  id: "2026-12-crm-page-nav",
  describe: "link the ZoidFlow CRM page from the header and the footer",

  async apply(prisma) {
    const notes: string[] = [];

    const inHeader = await prisma.navigationItem.findFirst({ where: { menu: "HEADER", parentId: null, href: "/crm" }, select: { id: true } });
    if (!inHeader) {
      const last = await prisma.navigationItem.findFirst({ where: { menu: "HEADER", parentId: null }, orderBy: { displayOrder: "desc" }, select: { displayOrder: true } });
      await prisma.navigationItem.create({
        data: { menu: "HEADER", parentId: null, label: "CRM", href: "/crm", displayOrder: (last?.displayOrder ?? 0) + 10, visible: true },
      });
      notes.push("header link added");
    }

    const column = await prisma.navigationItem.findFirst({ where: { menu: "FOOTER", parentId: null, label: "Company" }, select: { id: true } });
    if (column) {
      const inFooter = await prisma.navigationItem.findFirst({ where: { menu: "FOOTER", parentId: column.id, href: "/crm" }, select: { id: true } });
      if (!inFooter) {
        await prisma.navigationItem.create({
          data: { menu: "FOOTER", parentId: column.id, label: "ZoidFlow CRM", href: "/crm", displayOrder: 90, visible: true },
        });
        notes.push("footer link added");
      }
    }
    return notes.join("; ") || "already linked";
  },
};
