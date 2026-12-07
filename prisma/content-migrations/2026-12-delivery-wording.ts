import type { ContentMigration } from "./types";

/**
 * One delivery statement everywhere: "Delivery timeline confirmed on your quotation."
 *
 * The shared delivery note on software products said the licence was provisioned "typically within one
 * business day of a confirmed purchase order", which is a promise the quotation, not the page, should
 * make. This rewrites it on every product that still carries it. The first sentence becomes the
 * statement above, because the Delivery line in the quick facts shows the first sentence.
 *
 * Idempotent, and an administrator's own wording is kept: only the "typically within one business day of
 * a confirmed purchase order" clause is removed, and the statement is added in front only if it is absent.
 */
const STATEMENT = "Delivery timeline confirmed on your quotation.";
const CLAUSE = /,?\s*typically within one business day of a confirmed purchase order/i;

export const deliveryWording: ContentMigration = {
  id: "2026-12-delivery-wording",
  describe: "use 'Delivery timeline confirmed on your quotation' in place of the one-business-day delivery claim",

  async apply(prisma) {
    const rows = await prisma.product.findMany({
      where: { deliveryNotes: { contains: "within one business day", mode: "insensitive" } },
      select: { id: true, deliveryNotes: true },
    });
    let changed = 0;
    for (const row of rows) {
      const text = row.deliveryNotes ?? "";
      if (!CLAUSE.test(text)) continue;
      let next = text.replace(CLAUSE, "").replace(/\s+\./g, ".").trim();
      if (!next.toLowerCase().includes("delivery timeline confirmed on your quotation")) next = `${STATEMENT} ${next}`;
      await prisma.product.update({ where: { id: row.id }, data: { deliveryNotes: next } });
      changed += 1;
    }
    return changed > 0 ? `${changed} product delivery note(s) rewritten` : "nothing to change";
  },
};
