import { applyCmsCopy } from "./cms-copy";
import type { ContentMigration } from "./types";

/**
 * Part D: the three Office LTSC pages each own one search. This hub owns "compare Office LTSC 2024 editions"; the
 * two product pages own the Standard and the Professional Plus price. The hub's product list shows both editions so
 * a reader can reach either one. Wording is the page's own; no price or fact is added.
 */
export const LTSC_HUB_TITLE = "Office LTSC 2024: Standard vs Pro Plus Compared";
export const LTSC_HUB_DESCRIPTION =
  "Compare Office LTSC 2024 Standard and Professional Plus: perpetual, device-bound licences for systems that must not change. GST invoice. Get a quote today.";

export const ltscHubCopy: ContentMigration = {
  id: "2026-12-ltsc-hub-copy",
  describe: "Office LTSC hub: compare-editions title and description, both editions in the product list",

  async apply(prisma) {
    const summary = await applyCmsCopy(prisma, [{ slug: "microsoft-office-ltsc", title: LTSC_HUB_TITLE, description: LTSC_HUB_DESCRIPTION }]);
    const page = await prisma.page.findUnique({ where: { slug: "microsoft-office-ltsc" }, select: { id: true } });
    let grid = 0;
    if (page) {
      const section = await prisma.pageSection.findFirst({ where: { pageId: page.id, type: "PRODUCT_GRID" } });
      const data = section?.data as { slugs?: string[]; limit?: number } | null | undefined;
      const both = ["microsoft-office-ltsc-standard-2024", "microsoft-office-ltsc-professional-plus-2024"];
      if (section && data && JSON.stringify(data.slugs) !== JSON.stringify(both)) {
        await prisma.pageSection.update({ where: { id: section.id }, data: { data: { ...data, slugs: both, limit: 2 } as object } });
        grid = 1;
      }
    }
    return `${summary} ${grid} product list(s) now show both editions.`;
  },
};
