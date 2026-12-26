import type { Prisma } from "@prisma/client";

import type { ContentMigration } from "./types";

/**
 * The cookie and privacy policies, brought in line with three changes made together.
 *
 * 1. **India asks first.** Google's measurement now waits for a yes in India as well as the EEA, the
 *    United Kingdom and Switzerland (`CONSENT_DENIED_REGIONS`). Every sentence that said "everywhere
 *    else, including India, it runs until you turn it off" is rewritten. India is described as a choice
 *    made ahead of the Digital Personal Data Protection Act, not as a legal requirement that already
 *    applies, because that is what it is.
 * 2. **Meta's pixel is in the cookie list.** It loads only after a visitor accepts, in every country, and
 *    sets two cookies, `_fbp` and `_fbc`, which last about 90 days according to Meta's developer
 *    documentation. Until now the cookie policy did not name them.
 * 3. **Two statements on the cookie policy were wrong.** "No tag manager" (a Google Tag Manager container
 *    is configured) and "no sharing with advertisers other than through Google" (Meta, once accepted).
 * 4. **Account deletion.** The rights list says customers can close their own account.
 *
 * ## Method
 *
 * Replaces exact sentences wherever they occur in the two pages, rather than writing a fixed position,
 * because both pages are editable in the admin panel. A sentence somebody has already reworded is left
 * alone. Runs after `2026-12-privacy-payments-and-tracking`, whose wording some of these replace; if that
 * has not run, those passages are simply not found.
 */

const ASKED = "the EEA, the United Kingdom and Switzerland";
const ASKED_IN = `India, ${ASKED}`;

type Replacement = { from: string; to: string };

const REPLACEMENTS: Replacement[] = [
  // Cookie policy: summary line under the heading.
  {
    from: `In ${ASKED} those two wait until you accept; everywhere else they run unless you turn them off`,
    to: `In ${ASKED_IN} those two wait until you accept; everywhere else they run unless you turn them off`,
  },
  // Cookie policy: main explanation.
  {
    from: `In ${ASKED}, where the law requires us to ask first, Google Analytics and Google's advertising measurement are switched off until you accept`,
    to: `In ${ASKED_IN} Google Analytics and Google's advertising measurement are switched off until you accept. In the last three that is because the law requires us to ask first; in India it is because we have chosen to ask first, ahead of the Digital Personal Data Protection Act`,
  },
  {
    from: "We do this because we want to know which pages and products people actually use",
    to:
      "Meta's advertising measurement is different: its pixel is never loaded until you accept, in any country, and a refusal is remembered.\n\n" +
      "We do this because we want to know which pages and products people actually use",
  },
  // Cookie policy: what the site never does.
  {
    from: `Nothing at all until you accept, in ${ASKED}. Elsewhere analytics and advertising measurement run from your first page view, and the notice at the foot of the screen is how you switch them off.`,
    to: `Nothing at all until you accept, in ${ASKED_IN}. Elsewhere Google's analytics and advertising measurement run from your first page view, and the notice at the foot of the screen is how you switch them off. Meta's pixel waits for a yes everywhere.`,
  },
  {
    from: "No tag manager. The tag is a fixed snippet in the page source, not a container anyone can add further tags to later.",
    to: "Google Tag Manager is used to manage Google's measurement tags on public pages. It is never loaded on signed-in pages, and Google's tags follow the answer you give in the notice.",
  },
  {
    from: "No selling of personal data, and no sharing of it with advertisers other than through Google's own measurement described above.",
    to: "No selling of personal data, and no sharing of it with advertisers other than through Google's own measurement and, if you accept it, Meta's pixel, both described above.",
  },
  // Privacy policy: Google paragraph (as worded by 2026-12-privacy-payments-and-tracking).
  {
    from: `In ${ASKED}, if you refuse or simply never answer, none of that is sent and no advertising identifier is created. Everywhere else, including India, Google's measurement runs from your first page view and stops when you turn it off in the cookie policy.`,
    to: `In ${ASKED_IN}, if you refuse or simply never answer, none of that is sent and no advertising identifier is created. Everywhere else, Google's measurement runs from your first page view and stops when you turn it off in the cookie policy.`,
  },
  // Privacy policy: cookies paragraph.
  {
    from: `In ${ASKED} both stay switched off until you accept; everywhere else Google's measurement runs until you turn it off.`,
    to: `In ${ASKED_IN} both stay switched off until you accept; everywhere else Google's measurement runs until you turn it off.`,
  },
  // Privacy policy: the right to erasure now has a button.
  {
    from: "- **have it erased**, where we are not required to keep it for one of the reasons above;",
    to: "- **have it erased**, where we are not required to keep it for one of the reasons above. If you have an account you can close it yourself under Account, then Profile, then Delete your account: your name, email address and phone number are removed and your sign-in ends, while invoices, orders and licence records we must keep stay on file;",
  },
];

const META_COOKIE_ROWS = [
  {
    key: "_fbp",
    value:
      "Meta pixel. Lets Meta recognise the same browser so it can measure advertising. Set only after you accept, in every country",
  },
  {
    key: "_fbc",
    value:
      "Meta pixel. Set only if you arrived by clicking a Meta advertisement; it holds that click's identifier. Only after you accept",
  },
  {
    key: "The Meta pair — lifetime",
    value: "About 90 days, according to Meta's documentation, unless you clear them sooner",
  },
  {
    key: "The Meta pair — where",
    value: "Public pages only. Never in your account, and never in the admin panel",
  },
];

function rewrite(value: unknown, hits: Set<string>): unknown {
  if (typeof value === "string") {
    let text = value;
    for (const { from, to } of REPLACEMENTS) {
      if (text.includes(from)) {
        text = text.replace(from, to);
        hits.add(from.slice(0, 40));
      }
    }
    return text;
  }
  if (Array.isArray(value)) return value.map((item) => rewrite(item, hits));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewrite(v, hits)]));
  }
  return value;
}

export const consentIndiaAndMetaCookies: ContentMigration = {
  id: "2026-12-consent-india-and-meta-cookies",
  describe: "policies: India asks before measuring, Meta's cookies are listed, account deletion is described",

  async apply(prisma) {
    const hits = new Set<string>();
    let cookiesAdded = 0;

    for (const slug of ["cookie-policy", "privacy"]) {
      const sections = await prisma.pageSection.findMany({
        where: { page: { slug } },
        select: { id: true, type: true, data: true },
      });

      for (const section of sections) {
        let data = rewrite(section.data, hits) as Record<string, unknown>;

        if (slug === "cookie-policy" && section.type === "KEY_VALUE_LIST") {
          const items = (data as { items?: Array<{ key: string; value: string }> }).items;
          if (
            Array.isArray(items) &&
            items.some((item) => item.key === "_ga") &&
            !items.some((item) => item.key === "_fbp")
          ) {
            data = { ...data, items: [...items, ...META_COOKIE_ROWS] };
            cookiesAdded += 1;
          }
        }

        if (JSON.stringify(data) !== JSON.stringify(section.data)) {
          await prisma.pageSection.update({
            where: { id: section.id },
            data: { data: data as Prisma.InputJsonObject },
          });
        }
      }
    }

    const parts: string[] = [];
    if (hits.size) parts.push(`${hits.size} passage(s) rewritten`);
    if (cookiesAdded) parts.push("Meta cookies added to the cookie list");
    return parts.length ? parts.join("; ") : "the policies already say all of it; nothing changed";
  },
};
