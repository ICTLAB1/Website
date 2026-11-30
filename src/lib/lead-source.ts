import { CAMPAIGN_NAMES } from "@/lib/campaign-names";

/**
 * Where an enquiry came from, in words a salesperson can read at a glance.
 *
 * Pure and dependency-free so the same function runs in the browser (for the
 * GA4 `generate_lead` parameter) and on the server (for the email, the stored
 * label and the CRM record), and so the two can never disagree.
 */

export const TOUCH_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "msclkid",
  "referrer",
  "landing",
] as const;

export type TouchKey = (typeof TOUCH_KEYS)[number];

/** One visit's worth of source information. `at` is epoch milliseconds. */
export type Touch = Partial<Record<TouchKey, string>> & { at?: number };

export const MAX_FIELD = 200;

/** Strips markup and control characters, trims and caps a single value. */
export function cleanValue(raw: unknown, max = MAX_FIELD): string | undefined {
  if (typeof raw !== "string") return undefined;
  const text = raw
    .replace(/<[^>]*>?/g, "")
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .trim()
    .slice(0, max);
  return text === "" ? undefined : text;
}

/** A touch with only known keys, each cleaned. Unknown keys are dropped. */
export function cleanTouch(raw: unknown): Touch {
  if (!raw || typeof raw !== "object") return {};
  const source = raw as Record<string, unknown>;
  const touch: Touch = {};
  for (const key of TOUCH_KEYS) {
    const value = cleanValue(source[key]);
    if (value) touch[key] = value;
  }
  if (typeof source.at === "number" && Number.isFinite(source.at) && source.at > 0) touch.at = source.at;
  return touch;
}

/** Parses the `first_touch` form field; an empty touch on anything unreadable. */
export function parseTouchJson(json: string | undefined | null): Touch {
  if (!json) return {};
  try {
    return cleanTouch(JSON.parse(json));
  } catch {
    return {};
  }
}

const AI_HOSTS = ["chatgpt.com", "chat.openai.com", "perplexity.ai", "gemini.google.com", "copilot.microsoft.com", "claude.ai"];

function hostOf(referrer: string | undefined): string | undefined {
  if (!referrer) return undefined;
  try {
    const host = new URL(referrer.includes("://") ? referrer : `https://${referrer}`).hostname.toLowerCase();
    return host.replace(/^www\./, "") || undefined;
  } catch {
    return undefined;
  }
}

const matches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** The campaign's readable name: a mapped ID, the tag as given, or a placeholder. */
export function campaignName(utmCampaign: string | undefined): string {
  const campaign = utmCampaign?.trim();
  if (!campaign) return "(campaign not tagged)";
  return CAMPAIGN_NAMES[campaign] ?? campaign;
}

const isPaidMedium = (medium: string | undefined) => /^(paid|cpc|ppc|cpm|display)/i.test(medium ?? "");

/** Label for one touch; null when the touch says nothing about its origin. */
export function labelForTouch(touch: Touch): string | null {
  const source = touch.utm_source?.toLowerCase();
  const medium = touch.utm_medium?.toLowerCase();
  const paid = isPaidMedium(medium);
  const host = hostOf(touch.referrer);

  if (touch.gclid || touch.gbraid || touch.wbraid || (source === "google" && paid)) {
    return `Google Ads – ${campaignName(touch.utm_campaign)}`;
  }
  if (touch.msclkid || ((source === "bing" || source === "microsoft") && paid)) {
    return `Bing Ads – ${campaignName(touch.utm_campaign)}`;
  }
  if (touch.fbclid || (source && /^(facebook|fb|instagram|ig|meta)$/.test(source))) {
    return paid ? `Meta Ads – ${campaignName(touch.utm_campaign)}` : "Facebook/Instagram (organic)";
  }
  if (source === "linkedin") return "LinkedIn";
  if (source === "whatsapp") return "WhatsApp";

  const aiHost = host && AI_HOSTS.find((domain) => matches(host, domain));
  if (aiHost) return `AI assistant – ${aiHost}`;

  if (source) {
    const name = touch.utm_source!;
    return medium ? `${name} (${touch.utm_medium})` : name;
  }

  if (host) {
    if (/(^|\.)google\.[a-z.]+$/.test(host)) return "Google search (organic)";
    if (matches(host, "bing.com")) return "Bing search (organic)";
    if (matches(host, "linkedin.com") || host === "lnkd.in") return "LinkedIn";
    if (matches(host, "whatsapp.com") || host === "wa.me") return "WhatsApp";
    if (matches(host, "facebook.com") || matches(host, "instagram.com") || host === "l.facebook.com") {
      return "Facebook/Instagram (organic)";
    }
    return `Referral – ${host}`;
  }
  return null;
}

export const UNKNOWN_SOURCE = "Direct / unknown";

export type LeadSource = {
  label: string;
  /** The touch the label was read from. */
  touch: Touch;
  /** Set when the first visit looks different from the one that is labelled. */
  first: { label: string; at?: number } | null;
};

/** Last touch, falling back to first touch; "Direct / unknown" only if neither says. */
export function leadSource(last: Touch | undefined, first: Touch | undefined): LeadSource {
  const lastTouch = last ?? {};
  const firstTouch = first ?? {};
  const lastLabel = labelForTouch(lastTouch);
  const firstLabel = labelForTouch(firstTouch);

  const label = lastLabel ?? firstLabel ?? UNKNOWN_SOURCE;
  const touch = lastLabel ? lastTouch : firstLabel ? firstTouch : lastTouch;
  const differs = firstLabel !== null && firstLabel !== label;

  return { label, touch, first: differs ? { label: firstLabel, at: firstTouch.at } : null };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "24 Nov 2026", in UTC so the server and the tests agree. */
export function formatTouchDate(at: number | undefined): string | null {
  if (!at) return null;
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** The lines shown under the reference in the internal emails. */
export function leadSourceLines(source: LeadSource): string[] {
  const lines = [`Lead source: ${source.label}`];
  if (source.touch.utm_term) lines.push(`Keyword: ${source.touch.utm_term}`);
  if (source.touch.landing) lines.push(`Landing page: ${source.touch.landing}`);
  if (source.first) {
    const date = formatTouchDate(source.first.at);
    lines.push(`First visit: ${source.first.label}${date ? `, ${date}` : ""}`);
  }
  return lines;
}
