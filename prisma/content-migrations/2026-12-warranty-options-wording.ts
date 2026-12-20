import type { ContentMigration } from "./types";

/**
 * Build-by-build HP descriptions listed warranty values in the order the builds happened to be stored: "Warranty: 3 years,
 * 1 year." That reads as a contradiction. A list of plain year counts is rewritten as the options a buyer can choose between,
 * smallest first: "Warranty options: 1 or 3 years." Anything else in the sentence (onsite, parts-only) is left exactly as it was.
 */
const SENTENCE = /Warranty: ((?:\d+ years?)(?:, \d+ years?)+)\./g;

export const rewriteWarrantyList = (text: string) =>
  text.replace(SENTENCE, (_match, list: string) => {
    const years = [...new Set(list.split(", ").map((part) => parseInt(part, 10)))].sort((a, b) => a - b);
    if (years.length === 1) return `Warranty: ${years[0]} year${years[0] === 1 ? "" : "s"}.`;
    const head = years.slice(0, -1).join(", ");
    return `Warranty options: ${head} or ${years[years.length - 1]} years.`;
  });

export const warrantyOptionsWording: ContentMigration = {
  id: "2026-12-warranty-options-wording",
  describe: "HP build descriptions list warranty as options (1, 3 or 5 years) instead of an unordered list",

  async apply(prisma) {
    const products = await prisma.product.findMany({ where: { description: { contains: "Warranty: " } }, select: { id: true, description: true } });
    let changed = 0;
    for (const product of products) {
      const description = rewriteWarrantyList(product.description);
      if (description === product.description) continue;
      await prisma.product.update({ where: { id: product.id }, data: { description } });
      changed += 1;
    }
    return `${changed} description(s) reworded`;
  },
};
