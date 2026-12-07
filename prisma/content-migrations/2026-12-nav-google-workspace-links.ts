import type { ContentMigration } from "./types";

/**
 * Completes "Google Workspace in the Products menu".
 *
 * The Products menu is a mega menu: each child of Products is a column heading, and a child with
 * no links of its own is not drawn. The earlier migration (2026-12-nav-google-workspace) added the
 * heading but no links under it, so nothing appeared. This adds the column's links: the hub and the
 * four plan pages. Idempotent: a link is added only while its address is missing from the column, and
 * the column itself is created if it is somehow absent.
 */
const LINKS = [
  { label: "Google Workspace overview", href: "/google-workspace", order: 10 },
  { label: "Business Starter", href: "/products/google-workspace-business-starter", order: 20 },
  { label: "Business Standard", href: "/products/google-workspace-business-standard", order: 30 },
  { label: "Business Plus", href: "/products/google-workspace-business-plus", order: 40 },
  { label: "Enterprise", href: "/products/google-workspace-enterprise", order: 50 },
];

export const navGoogleWorkspaceLinks: ContentMigration = {
  id: "2026-12-nav-google-workspace-links",
  describe: "give the Google Workspace column in the Products menu its links",

  async apply(prisma) {
    const products = await prisma.navigationItem.findFirst({ where: { menu: "HEADER", parentId: null, label: "Products" }, select: { id: true } });
    if (!products) return "no Products menu";

    let column = await prisma.navigationItem.findFirst({
      where: { menu: "HEADER", parentId: products.id, href: "/google-workspace" },
      select: { id: true },
    });
    if (!column) {
      column = await prisma.navigationItem.create({
        data: { menu: "HEADER", parentId: products.id, label: "Google Workspace", href: "/google-workspace", displayOrder: 35, visible: true },
        select: { id: true },
      });
    }

    let added = 0;
    for (const link of LINKS) {
      const exists = await prisma.navigationItem.findFirst({ where: { menu: "HEADER", parentId: column.id, href: link.href }, select: { id: true } });
      if (exists) continue;
      await prisma.navigationItem.create({
        data: { menu: "HEADER", parentId: column.id, label: link.label, href: link.href, displayOrder: link.order, visible: true },
      });
      added += 1;
    }
    return added > 0 ? `${added} link(s) added to the Google Workspace column` : "already complete";
  },
};
