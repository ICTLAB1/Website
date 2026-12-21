import { applyCmsCopy } from "./cms-copy";
import { LTSC_HUB_TITLE } from "./2026-12-ltsc-hub-copy";
import type { ContentMigration } from "./types";

/** The first hub description left out "India", so the page shortened it; this one already says it. */
export const LTSC_HUB_DESCRIPTION_V2 =
  "Compare Office LTSC 2024 Standard and Professional Plus in India: perpetual, device-bound licences for fixed systems. GST invoice. Get a quote today.";

export const ltscHubDescription: ContentMigration = {
  id: "2026-12-ltsc-hub-description",
  describe: "Office LTSC hub: meta description that names India and fits without trimming",

  async apply(prisma) {
    return applyCmsCopy(prisma, [{ slug: "microsoft-office-ltsc", title: LTSC_HUB_TITLE, description: LTSC_HUB_DESCRIPTION_V2 }]);
  },
};
