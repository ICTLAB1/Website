import type { ContentMigration } from "./types";
import { UNIT_SELL_PRODUCTS } from "./microsoft-unit-sell-list.generated";

/**
 * The Microsoft products in the owner's December 2026 price file that the site does not list yet.
 *
 * The owner supplied a Microsoft price file (408 rows) and asked for every product in it to be
 * listed with its price. Two decisions settled the details:
 *
 * - **The price is the file's "Unit Sell Price", exactly as it stands**, excluding GST, with no
 *   margin added. ("Discounted Price" is not used.)
 * - **Only products not already on the site.** A product is created only when nothing in the
 *   catalogue matches it: no variant with the same SKU, no product with the same address and no
 *   Microsoft product with the same name. Anything that matches is left exactly as it is, price
 *   included, so this cannot move a price on a live page.
 *
 * Rows with no price in the file (free items and trials) are not listed, and the few priced above
 * the largest amount the catalogue can store are listed at "On quote". The product copy only
 * restates the file: licence term, GST position and who supplies it.
 *
 * Safe to run twice: the second run finds every product and creates nothing.
 */
export const microsoftUnitSellList: ContentMigration = {
  id: "2026-12-microsoft-unit-sell-list",
  describe: "list the Microsoft products from the supplied price file that are not on the site yet",

  async apply(prisma) {
    const brand = await prisma.brand.findUnique({ where: { slug: "microsoft" }, select: { id: true, name: true } });
    if (!brand) return "no Microsoft brand record";

    const categories = await prisma.category.findMany({ select: { id: true, slug: true, name: true } });
    const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
    const fallback = categoryBySlug.get("productivity-collaboration");
    if (!fallback) return "no fallback category";

    const normal = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const existingSkus = new Set(
      (await prisma.productVariant.findMany({ select: { sku: true } })).map((variant) => variant.sku),
    );
    const existingSlugs = new Set((await prisma.product.findMany({ select: { slug: true } })).map((p) => p.slug));
    const existingNames = new Set(
      (await prisma.product.findMany({ where: { brandId: brand.id }, select: { name: true } })).map((p) =>
        normal(p.name),
      ),
    );

    let created = 0;
    let alreadyListed = 0;
    for (const item of UNIT_SELL_PRODUCTS) {
      const listed =
        existingSlugs.has(item.slug) ||
        existingNames.has(normal(item.name)) ||
        item.variants.some((variant) => existingSkus.has(variant.sku));
      if (listed) {
        alreadyListed += 1;
        continue;
      }

      const category = categoryBySlug.get(item.categorySlug) ?? fallback;
      const keywords = ["microsoft", ...item.name.toLowerCase().split(/\s+/).slice(0, 6)];
      const priced = item.variants.some((variant) => variant.listPriceMinor > 0);

      await prisma.product.create({
        data: {
          slug: item.slug,
          name: item.name,
          brandId: brand.id,
          categoryId: category.id,
          shortDescription: item.shortDescription,
          description: item.description,
          status: "ACTIVE",
          availability: "MADE_TO_ORDER",
          purchaseMode: priced ? "BOTH" : "ENQUIRY",
          popularity: 20,
          features: [],
          compatibility: [],
          keywords,
          searchText: [
            item.name,
            brand.name,
            category.name,
            item.shortDescription,
            ...keywords,
            ...item.variants.map((variant) => variant.sku),
          ]
            .join(" ")
            .toLowerCase()
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 2000),
          variants: {
            create: item.variants.map((variant) => ({
              sku: variant.sku,
              name: variant.name,
              licenceType: variant.licenceType,
              audience: variant.audience,
              termMonths: variant.termMonths,
              seats: 1,
              isDefault: variant.sku === item.defaultSku,
              currency: "INR",
              listPriceMinor: variant.listPriceMinor,
              gstRatePercent: 18,
              partNumber: variant.partNumber,
            })),
          },
        },
      });
      created += 1;
      existingSlugs.add(item.slug);
      existingNames.add(normal(item.name));
    }

    return `${created} Microsoft products listed from the supplied price file; ${alreadyListed} were already on the site and were left unchanged`;
  },
};
