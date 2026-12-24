import { ADOBE_ENTRIES } from "./2026-10-adobe-price-list";
import { ADOBE_2026_09_ROWS } from "./data/adobe-2026-09-rows";
import type { ContentMigration } from "./types";

/**
 * The Adobe catalogue, from Adobe's channel price list of 6 September 2026.
 *
 * The business asked for the Adobe products and prices on the site to be updated from that list, using the ESP
 * ("per year / per transaction") column as the listed price. It is the selling-price column; the DTP column beside it
 * is the distributor's transfer price and is not read. Prices are annual, per licence, excluding GST, rounded to the
 * rupee, with no margin added.
 *
 * ## What is loaded
 *
 * The Commercial sheet's yearly subscriptions at one user per licence, every quantity level as a variant: Level 1
 * (1–9 users) to Level 4 (100+), and Levels 12–14, the same bands on Adobe's 3-year VIP Select commitment. Left out:
 * Acrobat Sign, Stock, the Services API, InDesign Server and the other server products, ColdFusion, the generative
 * credit packs and the AI Assistant add-on, and the Education, CC Standard and NCO sheets. Within the loaded products,
 * rows that need Adobe's approval, order-quantity packs, promotional prices and "existing customers only" rows are not
 * loaded either: they are not a price a customer can simply pay.
 *
 * ## What an earlier import got wrong, and how this avoids it
 *
 * `2026-10-adobe-withdraw-imported` records why the first import of this kind was reversed: it renamed products and
 * replaced their SKUs (so a second variant appeared beside the old one, and a card showed a different price from the
 * product page), it double-prefixed "Adobe", and it overwrote prices the business had set itself. So:
 *
 * - A product already on the site keeps its slug, name and SKU. Its existing variant becomes Level 1 and is repriced in
 *   place; the other levels are added beside it. Nothing is renamed or duplicated.
 * - Acrobat Pro for Teams and Creative Cloud All Apps for Teams (which Adobe now sells as "Creative Cloud Pro for
 *   teams") are repriced the same way, on their existing URL and SKU; the second says in its description that it is
 *   now called Creative Cloud Pro. Creative Cloud for Enterprise is quoted on request and is not touched.
 * - A product that is new is named from the file's own family name, with "Adobe" put in front only where it is not
 *   there already, and described only with what the file states.
 *
 * Every price writes its own `Price` history row with a note. A second run finds every variant already at its figure
 * and changes nothing.
 */

const NOTE = "Adobe channel price list of 6 September 2026: ESP, annual, per licence, excluding GST.";

/** Creative Cloud for Enterprise is quoted on request and stays that way. */
const LEFT_ALONE = new Set(["Creative Cloud All Apps - Edition 4 for enterprise"]);

/** The file's family name → the product already on the site. */
const EXISTING_SLUG: Record<string, string> = {
  "Acrobat Pro for teams": "adobe-acrobat-pro-teams",
  // Adobe now sells "Creative Cloud All Apps" as "Creative Cloud Pro". Same product, same URL and SKU.
  "Creative Cloud Pro for teams": "adobe-creative-cloud-all-apps-teams",
  "Acrobat Standard for teams": "adobe-acrobat-standard-teams",
  "Acrobat Studio for teams": "adobe-acrobat-studio",
  "Photoshop for teams": "adobe-photoshop-teams",
  "Illustrator for teams": "adobe-illustrator-teams",
  "Premiere for teams": "adobe-premiere-pro-teams",
  "InDesign for teams": "adobe-indesign-teams",
  "After Effects for teams": "adobe-after-effects-teams",
  "Audition for teams": "adobe-audition-teams",
  "Lightroom w Classic for teams": "adobe-lightroom-teams",
  "InCopy for teams": "adobe-incopy-teams",
  "Dreamweaver for teams": "adobe-dreamweaver-teams",
  "Animate / Flash Professional for teams": "adobe-animate-teams",
  "Adobe Express for teams": "adobe-express-teams",
  "Substance 3D Collection for teams": "adobe-substance-3d-collection",
};

const LEVELS: Record<number, string> = {
  1: "1–9 users",
  2: "10–49 users",
  3: "50–99 users",
  4: "100+ users",
  12: "10–49 users, 3-year VIP Select commitment",
  13: "50–99 users, 3-year VIP Select commitment",
  14: "100+ users, 3-year VIP Select commitment",
};

export function productName(family: string): string {
  const base = family.replace(/\bfor teams\b/, "for Teams").replace(/\bfor enterprise\b/, "for Enterprise");
  return /^adobe\b/i.test(base) ? base : `Adobe ${base}`;
}

export function productSlug(family: string): string {
  return productName(family)
    .toLowerCase()
    .replace(/\bfor teams\b/, "teams")
    .replace(/\bfor enterprise\b/, "enterprise")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function categoryFor(family: string): string {
  if (/^Acrobat/i.test(family)) return "document-workflow";
  if (/^(Creative Cloud|Technical Suite|Substance)/i.test(family)) return "creative-suites";
  return "single-creative-apps";
}

const haystack = (parts: Array<string | null | undefined>) =>
  parts.filter((part): part is string => Boolean(part)).join(" ").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 2000);

export const adobeChannelPricelist: ContentMigration = {
  id: "2026-12-adobe-channel-pricelist",
  describe: "load the Adobe products and quantity-level prices from the 6 September 2026 channel price list (ESP)",

  async apply(prisma) {
    const brand = await prisma.brand.findFirst({ where: { slug: "adobe", deletedAt: null }, select: { id: true, name: true } });
    if (!brand) return "no Adobe brand; nothing changed";

    const categories = await prisma.category.findMany({ select: { id: true, slug: true, name: true } });
    const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
    const skuBySlug = new Map(ADOBE_ENTRIES.map((entry) => [entry.slug, entry.sku]));

    let created = 0;
    let added = 0;
    let repriced = 0;
    const skipped: string[] = [];

    for (const [family, levels] of ADOBE_2026_09_ROWS) {
      if (LEFT_ALONE.has(family)) continue;

      const existingSlug = EXISTING_SLUG[family];
      const slug = existingSlug ?? productSlug(family);
      const name = productName(family);
      const category = categoryBySlug.get(categoryFor(family));
      if (!category) {
        skipped.push(`${family} (no ${categoryFor(family)} category)`);
        continue;
      }

      let product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
      if (!product) {
        const short = `${name}: an annual subscription licence, priced per user per year, with a price for each quantity level.`;
        const keywords = ["adobe", ...name.toLowerCase().split(/\s+/).slice(0, 6)];
        product = await prisma.product.create({
          data: {
            slug,
            name,
            shortDescription: short,
            description: short,
            brandId: brand.id,
            categoryId: category.id,
            status: "ACTIVE",
            availability: "ON_REQUEST",
            purchaseMode: "BOTH",
            features: [],
            keywords,
            unitLabel: "licence",
            searchText: haystack([name, brand.name, category.name, short, keywords.join(" "), ...levels.map((l) => `ADB-${l[1]}`)]),
          },
          select: { id: true },
        });
        created += 1;
      }

      if (family === "Creative Cloud Pro for teams") {
        const note = "Adobe now sells Creative Cloud All Apps as Creative Cloud Pro.";
        const current = await prisma.product.findUnique({ where: { slug }, select: { id: true, description: true } });
        if (current && !(current.description ?? "").includes("Creative Cloud Pro")) {
          await prisma.product.update({
            where: { id: current.id },
            data: { description: `${(current.description ?? "").trim()} ${note}`.trim() },
          });
        }
      }

      for (const [level, part, rupees] of levels) {
        const listPriceMinor = rupees * 100;
        const label = `${LEVELS[level] ?? `Level ${level}`}, billed yearly`;
        // Level 1 of a product already on the site is the variant it already has, found by its own SKU.
        const sku = level === 1 && existingSlug && skuBySlug.get(existingSlug) ? skuBySlug.get(existingSlug)! : `ADB-${part}`;
        const variant = await prisma.productVariant.findUnique({
          where: { sku },
          select: { id: true, listPriceMinor: true, salePriceMinor: true, name: true, deletedAt: true },
        });

        if (variant) {
          if (variant.listPriceMinor === listPriceMinor && variant.salePriceMinor === null && variant.name === label && !variant.deletedAt) continue;
          const changed = variant.listPriceMinor !== listPriceMinor || variant.salePriceMinor !== null;
          await prisma.productVariant.update({
            where: { id: variant.id },
            data: { listPriceMinor, salePriceMinor: null, name: label, deletedAt: null },
          });
          if (changed) {
            await prisma.price.create({ data: { variantId: variant.id, listPriceMinor, gstRatePercent: 18, note: NOTE } });
            repriced += 1;
          }
        } else {
          const fresh = await prisma.productVariant.create({
            data: {
              productId: product.id,
              sku,
              name: label,
              licenceType: "SUBSCRIPTION_ANNUAL",
              termMonths: 12,
              seats: 1,
              isDefault: level === 1,
              currency: "INR",
              listPriceMinor,
              gstRatePercent: 18,
            },
            select: { id: true },
          });
          await prisma.price.create({ data: { variantId: fresh.id, listPriceMinor, gstRatePercent: 18, note: NOTE } });
          added += 1;
        }
      }
    }

    const parts = [`created ${created} Adobe product${created === 1 ? "" : "s"}`, `added ${added} price level${added === 1 ? "" : "s"}`, `repriced ${repriced} existing level${repriced === 1 ? "" : "s"}`];
    if (skipped.length > 0) parts.push(`skipped ${skipped.join(", ")}`);
    return parts.join(", ");
  },
};
