import type { Prisma } from "@prisma/client";

import type { ContentMigration } from "./types";

/**
 * Brings the privacy policy back in line with what the site actually does.
 *
 * ## Four statements that had stopped being true
 *
 * 1. **"No payments and no payment integration."** Card checkout for customers
 *    outside India is live, through Stripe's hosted payment page. Card details
 *    are typed on Stripe's page and never reach this site, which is still what
 *    the first half of that bullet promises, so that half stays.
 * 2. **"No advertising pixels … and no third-party analytics."** Google
 *    Analytics and Google's advertising measurement run, and a Meta (Facebook)
 *    pixel loads, and the same policy says so a few paragraphs later. The bullet
 *    contradicted its own page.
 * 3. **"If you refuse, or simply never answer, none of that is sent."** That is
 *    only true in the EEA, the UK and Switzerland. Everywhere else Google's
 *    measurement is on until the visitor turns it off, which the cookie policy
 *    says plainly. The privacy policy must say the same thing.
 * 4. **Recipients and transfers.** Stripe, and Meta once accepted, receive data
 *    and process it outside India. The policy ended "that is the complete list"
 *    without them, and "apart from those three" in the transfers paragraph.
 *
 * The Meta pixel itself loads only after a visitor accepts, in every country
 * (`components/analytics/meta-pixel.tsx`), so the wording says that.
 *
 * No behaviour changes in this release; only what the page says.
 *
 * Each edit finds the exact sentence it replaces and refuses to run twice. The
 * page is editable in the admin panel, so nothing is keyed on position.
 */

const PAYMENT_OLD =
  "This website processes no payments and has no payment integration; there is no field anywhere in it that accepts a payment credential.";
const PAYMENT_NEW =
  "This website never sees or stores them. Where a customer outside India pays by card, the card details are typed on a payment page hosted by Stripe, not on this site, and only the result of the payment comes back to us. There is no field anywhere on this site that accepts a payment credential.";

const TRACKING_OLD =
  "There are no advertising pixels, no social plug-ins, no session recording and no third-party analytics on this site.";
const TRACKING_NEW =
  "There is no session recording and there are no social plug-ins. The third-party measurement that does run on public pages (Google Analytics, Google's advertising measurement and a Meta pixel) is described below, and is never loaded on a signed-in page.";

const GOOGLE_OLD =
  "If you refuse, or simply never answer, none of that is sent and no advertising identifier is created.";
const GOOGLE_NEW =
  "In the EEA, the United Kingdom and Switzerland, if you refuse or simply never answer, none of that is sent and no advertising identifier is created. Everywhere else, including India, Google's measurement runs from your first page view and stops when you turn it off in the cookie policy.";

const RECIPIENTS_ANCHOR = "That is the complete list. We do not share personal data with anyone else";
const RECIPIENTS_NEW =
  "**Meta, if you accept it.** Our public pages also ask whether you accept Meta's advertising measurement. Nothing is loaded from Meta, in any country, until you accept. If you do, Meta receives which pages and products you viewed and an identifier for your browser, and may use them to measure and show advertising. If you refuse, or never answer, it is never loaded. Neither is it ever loaded on a signed-in page.\n\n" +
  "**Stripe, if you pay by card from outside India.** The card payment page is operated by Stripe, which receives the amount, our order reference and the email address you gave us, together with the payment details you type on its page. Stripe handles those under its own terms and privacy policy, and tells us whether the payment succeeded.\n\n";

const TRANSFERS_OLD =
  "Where you use the chat assistant, the messages you send it are processed by Anthropic outside India. Apart from those three, we do not transfer personal data outside India.";
const TRANSFERS_NEW =
  "Where you use the chat assistant, the messages you send it are processed by Anthropic outside India. Where you accept Meta's advertising measurement, that is processed by Meta outside India. Where you pay by card from outside India, the payment is processed by Stripe, which may handle it outside India. Apart from those, we do not transfer personal data outside India.";

const COOKIES_OLD =
  "; both stay switched off until you accept, and neither is ever loaded while you are signed in";
const COOKIES_NEW =
  ". In the EEA, the United Kingdom and Switzerland both stay switched off until you accept; everywhere else Google's measurement runs until you turn it off. Meta's pixel loads only after you accept, in every country. None of it is ever loaded while you are signed in";

type Edit = { from: string; to: string; label: string };

const TEXT_EDITS: Edit[] = [
  { from: GOOGLE_OLD, to: GOOGLE_NEW, label: "corrected the Google refusal wording" },
  { from: TRANSFERS_OLD, to: TRANSFERS_NEW, label: "added Meta and Stripe to transfers outside India" },
  { from: COOKIES_OLD, to: COOKIES_NEW, label: "made the cookies summary match the cookie policy" },
];

export const privacyPaymentsAndTracking: ContentMigration = {
  id: "2026-12-privacy-payments-and-tracking",
  describe: "privacy policy: say that Stripe card checkout, Google and a Meta pixel exist, and where they run",

  async apply(prisma) {
    const page = await prisma.page.findUnique({ where: { slug: "privacy" }, select: { id: true } });
    if (!page) return "no privacy page to amend; nothing changed";

    const sections = await prisma.pageSection.findMany({
      where: { pageId: page.id },
      select: { id: true, type: true, data: true },
    });

    const done = new Set<string>();

    for (const section of sections) {
      const data = section.data as { markdown?: unknown; items?: unknown } | null;
      if (!data) continue;
      let next: Prisma.InputJsonObject | null = null;

      if (section.type === "BULLETS" && Array.isArray(data.items)) {
        const items = (data.items as unknown[]).map((item) => {
          if (typeof item !== "string") return item;
          let text = item;
          if (text.includes(PAYMENT_OLD)) {
            text = text.replace(PAYMENT_OLD, PAYMENT_NEW);
            done.add("corrected the payments statement");
          }
          if (text.includes(TRACKING_OLD)) {
            text = text.replace(TRACKING_OLD, TRACKING_NEW);
            done.add("corrected the tracking statement");
          }
          return text;
        });
        if (items.some((item, i) => item !== (data.items as unknown[])[i])) {
          next = { ...data, items } as Prisma.InputJsonObject;
        }
      }

      if (section.type === "RICH_TEXT" && typeof data.markdown === "string") {
        let markdown = data.markdown;
        for (const edit of TEXT_EDITS) {
          if (markdown.includes(edit.from)) {
            markdown = markdown.replace(edit.from, edit.to);
            done.add(edit.label);
          }
        }
        if (markdown.includes(RECIPIENTS_ANCHOR) && !markdown.includes("**Meta, if you accept it.**")) {
          markdown = markdown.replace(RECIPIENTS_ANCHOR, RECIPIENTS_NEW + RECIPIENTS_ANCHOR);
          done.add("named Meta and Stripe among the recipients");
        }
        if (markdown !== data.markdown) next = { ...data, markdown } as Prisma.InputJsonObject;
      }

      if (next) {
        await prisma.pageSection.update({ where: { id: section.id }, data: { data: next } });
      }
    }

    return done.size > 0 ? [...done].join("; ") : "the privacy policy already says all of it; nothing changed";
  },
};
