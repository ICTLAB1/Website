import type { Prisma } from "@prisma/client";

import { leadSourceOf, touchesOf, type Attribution } from "@/lib/attribution";
import { leadSourceLines } from "@/lib/lead-source";

/**
 * What an enquiry stores about where it came from, and the lines its email shows.
 * One function, so the record, the email and the CRM payload cannot drift apart.
 */
export function leadSourceRecord(attribution: Attribution | undefined | null, site?: string) {
  const source = leadSourceOf(attribution);
  const { first } = touchesOf(attribution);
  const t = source.touch;

  const columns = {
    // An enquiry from the UAE site is tagged with that site, so the CRM can separate the two.
    leadSourceLabel: site ?? source.label,
    utmSource: t.utm_source ?? null,
    utmMedium: t.utm_medium ?? null,
    utmCampaign: t.utm_campaign ?? null,
    utmTerm: t.utm_term ?? null,
    utmContent: t.utm_content ?? null,
    gclid: t.gclid ?? null,
    fbclid: t.fbclid ?? null,
    referrer: t.referrer ?? null,
    landingPage: t.landing ?? null,
    firstTouchJson: (Object.keys(first).length > 0 ? first : undefined) as Prisma.InputJsonValue | undefined,
  };

  return {
    label: site ?? source.label,
    columns,
    lines: site ? [`Website: ${site}`, ...leadSourceLines(source)] : leadSourceLines(source),
  };
}
