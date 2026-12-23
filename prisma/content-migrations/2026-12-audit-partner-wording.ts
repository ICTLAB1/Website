import type { ContentMigration } from "./types";

/**
 * Site audit fix: the homepage's partner list read "Solution Partner", "Certified Partner" and "Partner".
 *
 * The designations TechZoid uses everywhere else are "Microsoft Solutions Partner and CSP partner", "Adobe Certified
 * Reseller" and "Autodesk reseller". A row is changed only while it still holds the old wording exactly, so a value
 * edited in the admin panel since is never overwritten.
 */
const CHANGES: Array<{ key: string; from: string; to: string }> = [
  { key: "Microsoft", from: "Solution Partner", to: "Solutions Partner and CSP partner" },
  { key: "Adobe", from: "Certified Partner", to: "Certified Reseller" },
  { key: "Autodesk", from: "Partner", to: "Reseller" },
];

export const auditPartnerWording: ContentMigration = {
  id: "2026-12-audit-partner-wording",
  describe: "homepage partner list: use the standard partner designations",

  async apply(prisma) {
    const sections = await prisma.pageSection.findMany({
      where: { type: "KEY_VALUE_LIST" },
      select: { id: true, data: true },
    });
    let changed = 0;
    for (const section of sections) {
      const data = section.data as { items?: Array<{ key: string; value: string }> } | null;
      if (!data || !Array.isArray(data.items)) continue;
      // Only the partner list: it has all three brand rows.
      const keys = new Set(data.items.map((item) => item.key));
      if (!CHANGES.every((change) => keys.has(change.key))) continue;
      let touched = false;
      const items = data.items.map((item) => {
        const change = CHANGES.find((entry) => entry.key === item.key && entry.from === item.value);
        if (!change) return item;
        touched = true;
        return { ...item, value: change.to };
      });
      if (!touched) continue;
      await prisma.pageSection.update({ where: { id: section.id }, data: { data: { ...data, items } } });
      changed += 1;
    }
    return changed ? `partner list updated in ${changed} section(s)` : "already updated";
  },
};
