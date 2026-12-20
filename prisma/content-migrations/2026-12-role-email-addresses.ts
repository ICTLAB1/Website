import type { ContentMigration } from "./types";

/**
 * Pages that showed a named person's mailbox now show a shared one.
 *
 * - the sales and enterprise addresses (on /enterprise, /gem-software-supplier and the city pages): abhinav.jain@ → sales@
 * - the grievance officer's email (on /privacy, /terms, /refund-policy and /delivery-policy): hr.vikas@ → support@.
 *   The officer's name and telephone number are required by law and are not touched.
 *
 * Each address can come from the settings row or from the environment variable it falls back to; the value the site is
 * actually using is read, and only an exact match with the old address is replaced. Anything somebody has chosen since is left alone.
 */
const SALES_NEW = "sales@techzoidtechnologies.com";
const SUPPORT_NEW = "support@techzoidtechnologies.com";

const FIELDS = [
  { field: "emailSales", env: "COMPANY_EMAIL_SALES", old: "abhinav.jain@techzoidtechnologies.com", next: SALES_NEW },
  { field: "emailEnterprise", env: "COMPANY_EMAIL_ENTERPRISE", old: "abhinav.jain@techzoidtechnologies.com", next: SALES_NEW },
  { field: "grievanceEmail", env: "COMPANY_GRIEVANCE_OFFICER_EMAIL", old: "hr.vikas@techzoidtechnologies.com", next: SUPPORT_NEW },
] as const;

export const roleEmailAddresses: ContentMigration = {
  id: "2026-12-role-email-addresses",
  describe: "sales, enterprise and grievance addresses move from personal mailboxes to shared ones",

  async apply(prisma) {
    const row = await prisma.siteSettings.findUnique({ where: { id: "singleton" }, select: { emailSales: true, emailEnterprise: true, grievanceEmail: true } });
    const changed: string[] = [];
    const data: Record<string, string> = {};
    for (const { field, env, old, next } of FIELDS) {
      const current = (row?.[field]?.trim() || process.env[env]?.trim() || "").toLowerCase();
      if (current === old) {
        data[field] = next;
        changed.push(field);
      }
    }
    if (changed.length === 0) return "no personal address in use";
    await prisma.siteSettings.upsert({ where: { id: "singleton" }, update: data, create: { id: "singleton", ...data } });
    return `changed: ${changed.join(", ")}`;
  },
};
