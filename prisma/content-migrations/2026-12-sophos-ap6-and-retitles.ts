import { createHash } from "node:crypto";

import type { ContentMigration } from "./types";

/**
 * Sophos has ended sales of the APX access points (end of life 31 Dec 2027) and now sells the AP6 Series.
 * The AP6 page is created as a quote-only family page like its siblings, the APX record is archived and its
 * address is redirected in next.config.ts. Two product names are also brought in line with what the
 * manufacturers now call them. Addresses never change; only the AP6 page is new.
 */
const AP6 = {
  slug: "sophos-ap6-series-access-points",
  name: "Sophos AP6 Series Access Points (Wi-Fi 6/6E)",
  shortDescription: "Sophos Wi-Fi 6/6E access points for indoor and outdoor use, managed from Sophos Central.",
  description:
    "The AP6 Series is Sophos's range of Wi-Fi 6 and Wi-Fi 6E access points, in indoor and outdoor models. They are managed from Sophos Central, the cloud console, and cannot be managed from a Sophos Firewall. Most models have multi-gigabit uplinks, and Sophos recommends its 2.5G switches to get the full speed. Active Threat Response can isolate compromised devices together with Sophos Switch and Sophos Firewall.\n\nReplaces the Sophos APX Series, which Sophos no longer sells (end of life 31 Dec 2027). Existing APX users: ask us about migration.\n\nModels, part numbers and configurations within the family differ. We settle coverage and capacity, the indoor or outdoor models and the switches with you and quote the hardware and the support contract together on a written quotation with a GST invoice.",
  features: [
    "Wi-Fi 6/6E access points, indoor and outdoor",
    "Managed from Sophos Central only",
    "Multi-gigabit uplinks on most models",
    "Quoted with support",
  ],
  compatibility: ["Sophos Central", "Sophos Switch and Sophos Firewall (Active Threat Response)"],
  keywords: ["Sophos AP6", "Sophos Wi-Fi 6 access point India", "Sophos AP6 price India", "Sophos access point"],
};

const DELIVERY =
  "Hardware is configured to the agreed bill of materials and shipped from the manufacturer or distributor. Lead times are confirmed in writing on the quotation before order placement.";
const SUPPORT = "Quoted with the support contract and its term stated on the quotation.";

export const sophosAp6AndRetitles: ContentMigration = {
  id: "2026-12-sophos-ap6-and-retitles",
  describe: "Sophos AP6 page, archive the APX page, rename ISA3000 and SMA 1000",

  async apply(prisma) {
    const notes: string[] = [];

    const brand = await prisma.brand.findUnique({ where: { slug: "sophos" }, select: { id: true } });
    const category = await prisma.category.findUnique({ where: { slug: "networking" }, select: { id: true } });
    if (brand && category && !(await prisma.product.findUnique({ where: { slug: AP6.slug }, select: { id: true } }))) {
      await prisma.product.create({
        data: {
          ...AP6,
          brandId: brand.id,
          categoryId: category.id,
          status: "ACTIVE",
          availability: "MADE_TO_ORDER",
          purchaseMode: "ENQUIRY",
          popularity: 40,
          deliveryNotes: DELIVERY,
          supportNotes: SUPPORT,
          variants: {
            create: [
              {
                sku: `SPH-${createHash("sha1").update(AP6.slug).digest("hex").slice(0, 8).toUpperCase()}`,
                name: "Configured to requirement",
                licenceType: "HARDWARE",
                audience: "COMMERCIAL",
                termMonths: null,
                seats: 1,
                isDefault: true,
                currency: "INR",
                listPriceMinor: 0,
                gstRatePercent: 18,
              },
            ],
          },
        },
      });
      notes.push("AP6 page created");
    }

    const apx = await prisma.product.updateMany({
      where: { slug: "sophos-apx-series-access-points", status: { not: "ARCHIVED" } },
      data: { status: "ARCHIVED" },
    });
    if (apx.count) notes.push("APX archived");

    const renames: Array<[string, string]> = [
      ["cisco-3000-series-industrial-security-appliances-isa", "Cisco Secure Firewall ISA3000"],
      ["sonicwall-sma-series-secure-mobile-access", "SonicWall SMA 1000 Series"],
    ];
    for (const [slug, name] of renames) {
      const result = await prisma.product.updateMany({ where: { slug, NOT: { name } }, data: { name } });
      if (result.count) notes.push(`${slug} renamed`);
    }
    return notes.length ? notes.join("; ") : "nothing to do";
  },
};
