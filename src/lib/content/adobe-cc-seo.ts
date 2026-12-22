import type { Faq } from "./guides";

/**
 * Prompt 29, part G1 (Adobe Creative Cloud buying searches): extra questions and the opening answer for the
 * Creative Cloud product page, which is the main page for those searches.
 *
 * Every Adobe fact below was read on adobe.com on 22 December 2026 and is written here in our own words:
 * - Plan names and what the teams plan adds: adobe.com/in/creativecloud/business/teams/plans.html. That page
 *   lists the full-apps teams plan as "Creative Cloud Pro for teams", with a single admin dashboard for adding,
 *   managing and assigning licences, simplified billing under one contract, a web Admin Console, and a note that
 *   you start by installing the Creative Cloud desktop app or signing in to Creative Cloud Home on the web.
 * - The individual plan and the free trial: adobe.com/in/creativecloud/plans.html and
 *   adobe.com/in/creativecloud/free-trial-download.html ("Try Creative Cloud Pro free for 7 days").
 * - Students and teachers: adobe.com/in/creativecloud/buy/students.html ("Creative Cloud Pro for students and
 *   teachers", for qualified students and teachers only, eligibility checked at checkout; the desktop apps run on
 *   Mac and Windows).
 *
 * Not confirmed on Adobe's pages, so left out: that "Creative Cloud Pro" replaced the name "All Apps"; which
 * apps (InDesign, Animate, Fresco, Character Animator) the teams plan includes; Adobe's install help page.
 *
 * No price is typed here: where an answer needs one it uses a `{{price:slug}}` token, read from the catalogue.
 */

const SLUG = "adobe-creative-cloud-all-apps-teams";
const PLANS = "https://www.adobe.com/in/creativecloud/business/teams/plans.html";
const INDIVIDUAL = "https://www.adobe.com/in/creativecloud/plans.html";
const TRIAL = "https://www.adobe.com/in/creativecloud/free-trial-download.html";
const STUDENTS = "https://www.adobe.com/in/creativecloud/buy/students.html";

export const ADOBE_CC_FAQS: Record<string, Faq[]> = {
  [SLUG]: [
    {
      question: "How much does Adobe Creative Cloud cost for a business in India?",
      answer:
        "Creative Cloud All Apps for Teams is {{price:adobe-creative-cloud-all-apps-teams}} per user per year excluding GST, which is {{gst:adobe-creative-cloud-all-apps-teams}} including 18% GST. The figure is indicative and a written quotation fixes it, with a GST invoice.",
    },
    {
      question: "Is Creative Cloud All Apps the same as Creative Cloud Pro?",
      answer: `Adobe's India page for business plans (${PLANS}) now lists its full-apps teams plan as Creative Cloud Pro for teams. We list the licence under its catalogue name, Creative Cloud All Apps for Teams, and confirm the exact current plan name on your written quotation before you order.`,
    },
    {
      question: "Individuals vs teams: which Adobe plan should a business buy?",
      answer: `Adobe's individual plans are for one person's own use, bought and managed by that person. Adobe's teams plans are for organisations: an administrator adds, manages and assigns licences from one admin dashboard, and billing is simplified under one contract. Adobe's page also describes a web Admin Console for licences and billing, and a way to reclaim assets when someone leaves. A business buying for staff normally wants teams, so the company owns the licences. Compare on Adobe's pages: [teams plans](${PLANS}) and [individual plans](${INDIVIDUAL}).`,
    },
    {
      question: "Is there a free trial of Adobe Creative Cloud?",
      answer: `Adobe offers its own free trial. Its trial page says "Try Creative Cloud Pro free for 7 days"; read Adobe's terms for the trial on [Adobe's free trial page](${TRIAL}). The trial is Adobe's offer and is started with Adobe, not through us.`,
    },
    {
      question: "How do I download and install Creative Cloud after buying?",
      answer: `Your administrator assigns you a seat in the Adobe Admin Console. Then sign in with the account the seat was assigned to, install the Creative Cloud desktop app, and install the apps you need from it. Adobe's page describes the same start: install the Creative Cloud desktop app, or sign in to Creative Cloud Home on the web. Adobe says the desktop apps run on both Mac and Windows. We help with seat assignment when you order.`,
    },
    {
      question: "Do you sell student or teacher plans?",
      answer: `Adobe's student and teacher plan, Creative Cloud Pro for students and teachers, is for qualified students and teachers only, and Adobe checks eligibility at checkout, so an eligible person buys it directly from Adobe. See [Adobe's education page](${STUDENTS}). TechZoid quotes business licences, with a GST invoice.`,
    },
  ],
};

/** The opening answer for the page. No price: the price is the catalogue's. */
export const ADOBE_CC_ANSWERS: Record<string, string> = {
  [`/products/${SLUG}`]:
    "Adobe Creative Cloud is Adobe's subscription for creative apps such as Photoshop, Illustrator and Premiere Pro. For a business, Adobe sells teams plans with an administrator who assigns and reclaims seats; Adobe's India page lists its full-apps teams plan as Creative Cloud Pro for teams. TechZoid quotes it per named user with a GST invoice. TechZoid is {reseller}.",
};
