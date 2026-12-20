import type { ContentMigration } from "./types";

/** The UAE office address read "SF2571 , Ajman" with a stray space before the comma. Only that exact space is removed. */
export const ajmanAddressSpacing: ContentMigration = {
  id: "2026-12-ajman-address-spacing",
  describe: "removes the stray space before the comma in the UAE office address",

  async apply(prisma) {
    const row = await prisma.siteSettings.findUnique({ where: { id: "singleton" }, select: { secondaryEntityAddress: true } });
    const current = row?.secondaryEntityAddress ?? "";
    if (!current.includes("SF2571 ,")) return "address already correct";
    await prisma.siteSettings.update({ where: { id: "singleton" }, data: { secondaryEntityAddress: current.split("SF2571 ,").join("SF2571,") } });
    return "UAE address spacing corrected";
  },
};
