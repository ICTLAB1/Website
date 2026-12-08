import type { ContentMigration } from "./types";

/**
 * A footer link to the Microsoft 365 price list, in the Software column beside the other Microsoft links.
 *
 * Idempotent: added only while that address is missing from the footer, and only if the Software column exists.
 */
export const footerM365PriceList: ContentMigration = {
  id: "2026-12-footer-m365-price-list",
  describe: "link the Microsoft 365 price list from the footer",

  async apply(prisma) {
    const column = await prisma.navigationItem.findFirst({
      where: { menu: "FOOTER", parentId: null, label: "Software" },
      select: { id: true },
    });
    if (!column) return "no Software column in the footer";

    const exists = await prisma.navigationItem.findFirst({
      where: { menu: "FOOTER", parentId: column.id, href: "/microsoft-365-price-list" },
      select: { id: true },
    });
    if (exists) return "already linked";

    await prisma.navigationItem.create({
      data: {
        menu: "FOOTER",
        parentId: column.id,
        label: "Microsoft 365 price list",
        href: "/microsoft-365-price-list",
        // Straight after "Microsoft Office" (20), so the Microsoft links stay together.
        displayOrder: 25,
        visible: true,
      },
    });
    return "link added";
  },
};
