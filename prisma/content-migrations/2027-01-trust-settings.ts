import type { ContentMigration } from "./types";

/**
 * The Google rating (4.6 from 24 reviews) and the year the company started (2021), as the owner gave them, entered
 * once into the settings row so the badge and the "Since" line have something to show. Only fills a value that is still
 * empty, so anything an administrator has entered since is left alone.
 */
export const trustSettings: ContentMigration = {
  id: "2027-01-trust-settings",
  describe: "enter the Google rating, review count and founding year in Settings where they are empty",

  async apply(prisma) {
    const row = await prisma.siteSettings.findUnique({
      where: { id: "singleton" },
      select: { googleRatingTenths: true, googleReviewCount: true, foundedYear: true },
    });
    const data = {
      ...(row?.googleRatingTenths == null ? { googleRatingTenths: 46 } : {}),
      ...(row?.googleReviewCount == null ? { googleReviewCount: 24 } : {}),
      ...(row?.foundedYear == null ? { foundedYear: 2021 } : {}),
    };
    if (Object.keys(data).length === 0) return "already set; left as entered";
    await prisma.siteSettings.upsert({ where: { id: "singleton" }, create: { id: "singleton", ...data }, update: data });
    return `set ${Object.keys(data).join(", ")}`;
  },
};
