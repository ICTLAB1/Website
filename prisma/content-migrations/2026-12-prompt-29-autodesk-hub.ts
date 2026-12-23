import type { ContentMigration } from "./types";

/**
 * Prompt 29, part H4 (first page): a download question on the /autodesk hub.
 *
 * The hub's questions live under the page's own topic, "hub:autodesk" (see 2026-12-reseller-hubs). One is added,
 * only while its text is absent, so an answer edited in the admin panel is never overwritten. The answer says only
 * what the Autodesk facts pack and Autodesk's account page support: a subscription is assigned to a user's Autodesk
 * account and the software is downloaded from that account's product tile.
 */
const TOPIC = "hub:autodesk";
const QUESTION = "How do I download Autodesk software after buying?";
const ANSWER =
  "Sign in to your Autodesk account at [manage.autodesk.com](https://manage.autodesk.com) with the account your subscription was assigned to, find the product's tile and choose Download. Autodesk's account is where earlier versions your subscription covers are downloaded from too. If you cannot see a product, ask your administrator to assign you a seat, or tell us and we will help with the assignment. TechZoid does not host the installers: the download always comes from Autodesk.";

export const prompt29AutodeskHub: ContentMigration = {
  id: "2026-12-prompt-29-autodesk-hub",
  describe: "download question on the Autodesk hub",

  async apply(prisma) {
    if (await prisma.faq.findFirst({ where: { topic: TOPIC, question: QUESTION }, select: { id: true } })) return "already there";
    const rows = await prisma.faq.findMany({ where: { topic: TOPIC }, select: { displayOrder: true } });
    if (rows.length === 0) return "the Autodesk hub has no question list of its own — left alone";
    const next = Math.max(...rows.map((row) => row.displayOrder)) + 10;
    await prisma.faq.create({ data: { topic: TOPIC, question: QUESTION, answer: ANSWER, displayOrder: next } });
    return "/autodesk: download question";
  },
};
