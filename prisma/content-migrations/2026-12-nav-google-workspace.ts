import type { ContentMigration } from "./types";

/**
 * Google Workspace in the Products menu, between Autodesk and Zoho. The /google-workspace hub and the
 * four plan pages already exist; the menu was the one place a visitor could not find them.
 * Idempotent: nothing is added if the link is already in the header.
 */
export const navGoogleWorkspace: ContentMigration = {
  id: "2026-12-nav-google-workspace",
  describe: "add Google Workspace to the Products menu",

  async apply(prisma) {
    if (await prisma.navigationItem.findFirst({ where: { menu: "HEADER", href: "/google-workspace" }, select: { id: true } })) {
      return "already in the menu";
    }
    const products = await prisma.navigationItem.findFirst({ where: { menu: "HEADER", parentId: null, label: "Products" }, select: { id: true } });
    if (!products) return "no Products menu to add it to";
    await prisma.navigationItem.create({
      data: { menu: "HEADER", parentId: products.id, label: "Google Workspace", href: "/google-workspace", displayOrder: 35, visible: true },
    });
    return "Google Workspace added to the Products menu";
  },
};
