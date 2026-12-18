import { applyCmsCopy, type CmsCopyEdit } from "./cms-copy";
import type { ContentMigration } from "./types";

/** Prompt 27, part E1: the Zoho Mail and Zoho Workplace landing pages. Product pages and the email hubs are set in code. */
export const E1_PAGES: CmsCopyEdit[] = [
  {
    slug: "zoho-mail",
    title: "Zoho Mail India – Business Email Plans & Setup",
    description: "Zoho Mail in India: business email on your own domain with setup and migration help. Quoted per user with a GST invoice. Get a quote from TechZoid today.",
    headline: "Zoho Mail for business email on your own domain",
    lead: "Zoho Mail is business email on your own domain, and this page covers mail Zoho for Indian companies: the plans we supply, setup and moving over from free email.",
  },
  {
    slug: "zoho-workplace",
    title: "Zoho Workplace – Email & Office Apps for India",
    description: "Zoho Workplace in India: business email with office, chat and storage apps, priced per user in rupees. GST invoice supplied. Get a quote from TechZoid.",
    headline: "Zoho Workplace: business email and office apps",
    lead: "Zoho Workplace is Zoho's suite of business email, office apps, chat and storage, and this page covers how we supply Zoho Workplace in India.",
  },
];

export const keywordsE1Email: ContentMigration = {
  id: "2026-12-keywords-e1-email",
  describe: "new titles, descriptions and headings for the Zoho Mail and Zoho Workplace landing pages",
  apply: (prisma) => applyCmsCopy(prisma, E1_PAGES),
};
