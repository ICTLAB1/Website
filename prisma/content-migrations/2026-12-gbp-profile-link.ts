import type { ContentMigration } from "./types";

/**
 * The business's own Google Business Profile, in the organisation's profile links.
 *
 * `sameAs` in the Organization and LocalBusiness data is how a search engine decides that a
 * listing elsewhere and this site are the same business. The profile's own `cid` link is the
 * one address that names the listing, so it is added beside the LinkedIn, Facebook, Instagram
 * and Trustpilot links already there.
 *
 * Idempotent: added only while it is missing.
 */
const PROFILE = "https://www.google.com/maps?cid=2609714992727643814";

export const gbpProfileLink: ContentMigration = {
  id: "2026-12-gbp-profile-link",
  describe: "add the Google Business Profile link to the organisation's profile links",

  async apply(prisma) {
    const settings = await prisma.siteSettings.findUnique({ where: { id: "singleton" }, select: { profileUrls: true } });
    if (!settings) return "no site settings row; nothing to update";
    const current = settings.profileUrls ?? "";
    if (current.split(/[\r\n]+/).some((line) => line.trim() === PROFILE)) return "already listed";
    await prisma.siteSettings.update({
      where: { id: "singleton" },
      data: { profileUrls: [current.trim(), PROFILE].filter(Boolean).join("\n") },
    });
    return "Google Business Profile added to the profile links";
  },
};
