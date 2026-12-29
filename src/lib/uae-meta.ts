import { UAE_DESCRIPTIONS } from "@/lib/content/uae-descriptions";
import { uaeText } from "@/lib/uae-wording";

/**
 * What a search engine shows for a page of the UAE site: its title and its description.
 *
 * Every page builds these for the Indian site. For the UAE site they are rebuilt here from the same words:
 * each piece is cleaned on its own (see `uaeText`), a piece that is only true in India is left out whole, and
 * what is left is fitted to the length a result can show: a title of 60 characters including the site name,
 * a description of 140 to 160. Nothing is cut into a fragment, and nothing is added that the page does not say
 * except one short sentence about where the quotation comes from.
 */

export const SITE_SUFFIX = " | TechZoid";
export const TITLE_LIMIT = 60;
export const DESCRIPTION_MIN = 140;
export const DESCRIPTION_MAX = 160;

/** Words that cannot end a title or a description: cutting there leaves a sentence hanging. */
const HANGING = /\b(?:and|or|&|in|for|the|of|to|with|from|by|on|at|a|an|your|our|vs|versus|is|are)$/i;

/** What may never appear in a UAE title or description. */
export const BANNED_IN_META = /₹|\bINR\b|\bGST|\bIndia\b|\bIndian\b|\bDelhi\b|\brupees?\b|Supplied to UAE and GCC businesses\.?\s*[A-Za-z]/;

const tidy = (value: string) => value.replace(/\s+/g, " ").trim();
const clean = (value: string, authored = false) => (authored ? tidy(value) : tidy(uaeText(value, { closer: false })));

function trimToWords(text: string, max: number): string {
  if (text.length <= max) return text;
  let cut = text.slice(0, max + 1);
  cut = cut.slice(0, Math.max(cut.lastIndexOf(" "), 0)).trim();
  cut = cut.replace(/[,;:–—-]+$/, "").trim();
  while (HANGING.test(cut)) cut = cut.replace(/\s*\S+$/, "").trim();
  return cut;
}

/** The part of a title that is true on the UAE site, as one string. */
function cleanTitleParts(raw: string, authored: boolean): string[] {
  const segments = raw.split(/\s+\|\s+/).map((segment) => segment.trim()).filter(Boolean);
  const out: string[] = [];
  for (const segment of segments) {
    // "AutoCAD vs AutoCAD LT Price: ₹1,41,250 vs ₹30,000": keep what comes before the part that names rupees.
    const pieces = segment.split(/\s*[:–—]\s+|\s+-\s+/);
    const kept: string[] = [];
    let cutAny = false;
    for (const piece of pieces) {
      const swapped = clean(piece, authored);
      if (!swapped || BANNED_IN_META.test(swapped)) {
        cutAny = true;
        break;
      }
      kept.push(swapped);
    }
    if (kept.length === 0) continue;
    const joined = kept.join(" – ");
    out.push(cutAny ? joined.replace(/\s+Prices?$/i, "") : joined);
  }
  return out;
}

/** A readable name for a page from its address, for a page whose own title cannot be used. */
export function nameFromPath(path: string): string {
  const last = path.split("/").filter(Boolean).pop() ?? "TechZoid";
  return last
    .split("-")
    .map((word) => (word.length <= 3 && /^(ai|crm|erp|vat|aed|uae|bim|cad|pdf|dlp|vpn|sso|mfa|edr|waf|sla|it)$/i.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

/**
 * A title of at most 60 characters once the site name is added.
 * `withSuffix` is true when the layout adds " | TechZoid" itself or the title keeps it.
 */
export function uaeTitle(raw: string, options: { path?: string; absolute?: boolean; authored?: boolean } = {}): string {
  const budget = TITLE_LIMIT - SITE_SUFFIX.length;
  const parts = cleanTitleParts(raw, Boolean(options.authored)).filter((part) => !/^TechZoid(?: Technologies)?$/i.test(part));
  let core = parts.join(" | ");
  if (!core) core = options.path ? nameFromPath(options.path) : "TechZoid";
  if (core.length > budget) {
    // Drop trailing parts (after " | ", then " – ") until it fits; then cut at a word.
    const chunks = core.split(/\s+\|\s+|\s+–\s+/);
    while (chunks.length > 1 && chunks.join(" – ").length > budget) chunks.pop();
    core = chunks.join(" – ");
    if (core.length > budget) core = trimToWords(core, budget);
  }
  return options.absolute ? `${core}${SITE_SUFFIX}` : core;
}

/** The sentences of a description that are true on the UAE site, each cleaned on its own. */
function descriptionSentences(raw: string, authored: boolean): string[] {
  const sentences = raw.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [raw];
  return sentences
    .map((sentence) => clean(sentence, authored))
    .filter((sentence) => sentence.length > 0)
    // The old boilerplate closers say nothing about the page.
    .filter((sentence) => !/^(?:get (?:a )?(?:written )?quote|request (?:a )?quote|supplied to UAE and GCC businesses|genuine licen[cs]es?)\.?$/i.test(sentence.replace(/\s+/g, " ")))
    .filter((sentence) => !BANNED_IN_META.test(sentence))
    .map((sentence) => (/[.!?]$/.test(sentence) ? sentence : `${sentence}.`));
}

/** Short sentences that say where a quotation comes from. They are chosen by the page's name and address, so pages differ. */
function tails(name: string, kind: string): string[] {
  const subject = name.length > 38 ? "this" : name;
  const generic = [
    `Request a written quotation from TechZoid in Ajman Free Zone.`,
    `Ask TechZoid in Ajman Free Zone for a written quotation.`,
    `Quoted in dirhams, excluding 5% UAE VAT, by TechZoid.`,
    `TechZoid quotes UAE and GCC businesses from Ajman Free Zone.`,
    `Talk to TechZoid about ${subject} for your business in the UAE.`,
  ];
  if (kind === "product") {
    return [
      `Prices are in dirhams and exclude 5% UAE VAT. Request a written quotation.`,
      `Ask TechZoid in Ajman Free Zone for a written quotation in dirhams.`,
      ...generic,
    ];
  }
  if (kind === "blog") {
    return [
      `Read the guide from TechZoid, serving UAE and GCC businesses.`,
      `A plain-English guide from TechZoid for UAE and GCC businesses.`,
      ...generic,
    ];
  }
  if (kind === "legal") {
    return [`Published by TechZoid, Ajman Free Zone, UAE.`, `Issued by TechZoid Technologies, Ajman Free Zone, UAE.`, ...generic];
  }
  return generic;
}

export function pageKind(path: string): "product" | "blog" | "legal" | "page" {
  if (path.startsWith("/products/")) return "product";
  if (path.startsWith("/blog/")) return "blog";
  if (/^\/(?:privacy|terms|refund-policy|delivery-policy|cookie-policy|legal-notice|acceptable-use-policy|website-disclaimer|accessibility|support-policy|service-level-agreement)$/.test(path)) return "legal";
  return "page";
}

function pick<T>(list: T[], seed: string): T[] {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const start = list.length === 0 ? 0 : hash % list.length;
  return [...list.slice(start), ...list.slice(0, start)];
}

/** A description of 140 to 160 characters, built from whole sentences. */
export function uaeDescription(raw: string, options: { title: string; path: string; authored?: boolean }): string {
  const written = UAE_DESCRIPTIONS[options.path];
  if (written) return written;
  const own = descriptionSentences(raw, Boolean(options.authored));
  const name = options.title.replace(/\s*\|\s*TechZoid$/i, "").trim();
  const extras = pick(tails(name, pageKind(options.path)), options.path);
  const lead = `${name.replace(/[.!?]+$/, "")}.`;

  const candidates: string[][] = [];
  // Whole sentences first, as many as fit.
  const fitted: string[] = [];
  for (const sentence of own) {
    if ([...fitted, sentence].join(" ").length <= DESCRIPTION_MAX) fitted.push(sentence);
  }
  if (fitted.length > 0) candidates.push(fitted);
  else if (own.length > 0) candidates.push([trimToWords(own[0]!, DESCRIPTION_MAX - 1).replace(/[.!?]*$/, ".")]);
  else candidates.push([lead]);

  for (const base of candidates) {
    let text = base.join(" ");
    if (text.length >= DESCRIPTION_MIN && text.length <= DESCRIPTION_MAX) return text;
    // Add the page's own name and then a tail, whichever makes it fit; try each tail in turn.
    const withLead = own.length > 0 && !text.toLowerCase().startsWith(name.toLowerCase().slice(0, 12)) ? [lead, ...base] : base;
    for (const prefix of [base, withLead]) {
      for (const tail of extras) {
        const t = [...prefix, tail].join(" ");
        if (t.length >= DESCRIPTION_MIN && t.length <= DESCRIPTION_MAX) return t;
      }
      for (const first of extras) {
        for (const second of extras) {
          if (first === second) continue;
          const t = [...prefix, first, second].join(" ");
          if (t.length >= DESCRIPTION_MIN && t.length <= DESCRIPTION_MAX) return t;
        }
      }
    }
    // Last resort: the longest whole-sentence text, cut at a word.
    text = [...withLead, extras[0]!].join(" ");
    const cut = trimToWords(text, DESCRIPTION_MAX - 1).replace(/[.!?]*$/, ".");
    if (cut.length >= DESCRIPTION_MIN) return cut;
    return trimToWords([...withLead, ...extras].join(" "), DESCRIPTION_MAX - 1).replace(/[.!?]*$/, ".");
  }
  return lead;
}
