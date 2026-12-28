import { uaeHref, uaeLinkable } from "@/lib/region";
/**
 * India wording to UAE wording, for the text a search engine shows (titles, descriptions, keywords) and
 * for the headings of pages that are the same on both sites.
 *
 * It only ever changes where a place is named, or removes what cannot be true on the UAE site (GST, rupee
 * amounts, Delhi addresses, GeM). It adds no claim: the one sentence it can introduce says the business
 * quotes for UAE and GCC businesses, which is what the UAE site does.
 *
 * Authored UAE pages (everything under `/ae`) are never passed through this: their copy was written for the
 * UAE and names the head office in New Delhi on purpose.
 */

const GST_CLOSERS =
  /(?:Supplied (?:across |in )India with a GST invoice|GST invoice on every order in India|Licensed for India, with a GST invoice|Supplied with a GST invoice)\.?/gi;

/** A sentence that cannot stand on the UAE site once the place names are swapped. */
const UNUSABLE = /₹|\bINR\b|\bRs\.?\s?\d|\brupees?\b|\blakhs?\b|\bcrores?\b|\bDelhi\b|Gurugram|Gurgaon|\bNoida\b|\bNCR\b|\bGeM\b|\bPSUs?\b|\bUdyam\b|Startup India|\bGSTR|\be-way\b|\bTDS\b|\bGST (?:Council|portal|return)/i;

/**
 * What is said about India itself, not about where the buyer is. Swapping the name would make it false
 * ("India's data protection law" is not the UAE's), so the whole sentence goes.
 */
const ABOUT_INDIA = /\bIndia[’']s\b|\bIndian (?:law|laws|government|regulat\w*|tax\w*|rupee|data|tender\w*|public sector|authorit\w*)\b|\bData Protection Act\b|\bDPDP\b/i;

/** A fact about where a maker comes from stays true wherever the buyer is. */
const ORIGIN = /\b((?:developed|made|built|founded|designed|headquartered|based) in) India\b/gi;

/** UAE VAT is 5%, and a UAE company quotes its Tax Registration Number where an Indian one gave a GSTIN. */
const VAT_SWAPS: Array<[RegExp, string]> = [
  [/\b18\s?%\s*GST\b/gi, "5% VAT"],
  [/\bGST (?:at|of) 18\s?%/gi, "VAT at 5%"],
  [/\bGST-registered\b/gi, "VAT-registered"],
  [/\bGSTIN\b/g, "Tax Registration Number (TRN)"],
  [/\bGST\b/g, "VAT"],
];

const INPUT_VAT_SENTENCE =
  "VAT-registered businesses can usually recover input VAT on a valid tax invoice, so send us your Tax Registration Number (TRN) and registered company name when you order, and confirm your own position with your accountant.";
const INPUT_CREDIT = /\binput (?:tax )?credit\b/i;

/**
 * What the UAE site must not say: it does not sell hardware. A sentence that still names hardware after the
 * phrases below are tidied is dropped, the same way a sentence about GST is.
 */
const HARDWARE =
  /\bhardware\b|\b(?:business|commercial) (?:laptops?|desktops?|computers?|PCs?)\b|\blaptops? and desktops?\b|\bdesktops? and laptops?\b|\brack servers?\b|\bstorage arrays?\b|\bproliant\b|\bpoweredge\b|\bthinkpad\b|\belitebook\b|\bfortigate\b|\bworkstations?\b|\blaptops?\b/i;

/** "Software and IT hardware" becomes "Software", "licensing, hardware and cloud" becomes "licensing and cloud", and so on. */
function withoutHardwarePhrases(text: string): string {
  return text
    .replace(/\b(software|licensing|cloud|services?)(?:,)? (?:and|&|\+) (?:IT |commercial |business |enterprise )?hardware(?: (?:and accessories(?: supply)?|procurement|supply|sourcing))?/gi, "$1")
    .replace(/,\s+(?:IT |commercial |business |enterprise )?hardware(?: (?:and accessories(?: supply)?|procurement|supply|sourcing))?(?=,| and | &)/gi, "")
    .replace(/\b(?:IT |commercial |business |enterprise )?hardware(?: (?:and accessories(?: supply)?|procurement|supply|sourcing))?,\s+/gi, "")
    .replace(/\s{2,}/g, " ");
}

const UAE_CLOSER = "Supplied to UAE and GCC businesses.";

export function uaeText(input: string, options: { closer?: boolean } = {}): string {
  if (!input) return input;
  let text = input;

  text = text.replace(/TechZoid Technologies, New Delhi, India\.?/gi, "TechZoid Technologies, Ajman Free Zone, UAE.");
  text = text.replace(GST_CLOSERS, UAE_CLOSER);
  text = text.replace(/,?\s+(?:with|on) an? (?:GST )?invoice/gi, (m) => (/GST/i.test(m) ? "" : m));
  text = text.replace(/,?\s+(?:with|on) a GST invoice/gi, "");

  // Titles: "X Price in India 2026 – Buy Licence" has no price to speak of on the UAE site.
  text = text.replace(/\s+Price in India(?:\s+20\d\d)?/gi, " in the UAE");
  text = text.replace(/–\s*Buy Licen[cs]e/gi, "– Get Quote");
  text = text.replace(/\bprice in India\b/gi, "quote in the UAE");

  // Judge each sentence on its own, before any word is swapped: a sentence about India itself is dropped whole.
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [text];
  let creditSaid = false;
  const kept: string[] = [];
  for (const raw of sentences) {
    if (ABOUT_INDIA.test(raw)) continue;
    let sentence = raw;
    if (INPUT_CREDIT.test(sentence)) {
      // One plain sentence in its place, once.
      if (!creditSaid) kept.push(`${INPUT_VAT_SENTENCE}${/\s$/.test(sentence) ? " " : ""}`);
      creditSaid = true;
      continue;
    }
    const origins: string[] = [];
    sentence = sentence.replace(ORIGIN, (_m, lead: string) => {
      origins.push(lead);
      return `${lead} \u0000${origins.length - 1}\u0000`;
    });
    sentence = sentence.replace(/\bacross India\b/gi, "across the UAE and GCC");
    sentence = sentence.replace(/\b(in|for|to|throughout) India\b/gi, "$1 the UAE");
    sentence = sentence.replace(/\bIndian\b/g, "UAE");
    sentence = sentence.replace(/\bIndia\b/g, "UAE");
    sentence = sentence.replace(/\u0000\d+\u0000/g, "India");
    for (const [pattern, replacement] of VAT_SWAPS) sentence = sentence.replace(pattern, replacement);
    kept.push(sentence);
  }
  text = withoutHardwarePhrases(kept.join(""));

  // Drop whatever sentence still names something that only exists in India, or that the UAE site does not sell.
  const rest = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [text];
  const survivors = rest.filter((s) => !UNUSABLE.test(s) && !HARDWARE.test(s)).join("").replace(/\s{2,}/g, " ").trim();
  const dropped = survivors.length < text.trim().length;
  // Nothing left means the whole text was about India or hardware: it is dropped, never cut into a fragment.
  const result = survivors;
  // A description that lost its closing sentence says where it quotes from.
  if (options.closer !== false && dropped && result.length > 0 && !/\bUAE\b/.test(result)) return `${result} ${UAE_CLOSER}`.trim();
  return result;
}

/** A keyword list for the UAE site: wording swapped, and any keyword that is about India or GST removed. */
export function uaeKeywords(keywords: readonly string[]): string[] {
  const out: string[] = [];
  for (const keyword of keywords) {
    if (UNUSABLE.test(keyword) || /\bgst/i.test(keyword) || /\bindia\b/i.test(keyword) && /price list/i.test(keyword)) continue;
    const swapped = keyword.replace(/\bindian?\b/gi, "UAE");
    if (!out.includes(swapped)) out.push(swapped);
  }
  return out;
}

/**
 * A page body (markdown) for the UAE site: paragraphs and list items have their India-only sentences
 * dropped and place names swapped (see `uaeText`); headings, tables and anything with a link are left
 * alone so no markup can be cut in half.
 */
export function uaeBody(body: string): string {
  const unlink = (line: string) =>
    line.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (whole, label: string, href: string) => (uaeLinkable(uaeHref(href)) ? whole : label));
  return body
    .split("\n\n")
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed || /^>\s|^\|/.test(trimmed)) return block;
      return trimmed
        .split("\n")
        .map((line) => {
          const heading = line.match(/^(#{1,6}\s+)(.*)$/);
          if (heading) {
            const text = uaeText(unlink(heading[2]!), { closer: false });
            return text ? `${heading[1]}${text}` : "";
          }
          const marker = line.match(/^(\s*(?:[-*]\s|\d+\.\s))/)?.[0] ?? "";
          const cleaned = uaeText(unlink(line.slice(marker.length)), { closer: false });
          return cleaned ? `${marker}${cleaned}` : "";
        })
        .filter((line) => line.length > 0)
        .join("\n");
    })
    .filter((block) => block.trim().length > 0)
    .join("\n\n");
}

const PRICES_SHOWN_SENTENCE =
  "Prices are shown in dirhams and exclude 5% UAE VAT, and a written quotation confirms the final price.";
const STALE_PRICING = /quote-only|rather than publish|than show a figure|do not publish prices|rupee prices on our main site/i;

/**
 * The authored UAE pages were written while the UAE site published no prices. Now that it shows them, this
 * replaces every sentence that says otherwise with one that is true, and swaps the two questions about the
 * missing prices for a plain answer. Used on the UAE host only, and only while prices are shown.
 */
export function uaePricedText(text: string): string {
  const sentences = text.match(/[^.]+\.(?:\s+|$)/g);
  if (!sentences || !STALE_PRICING.test(text)) return text;
  let said = false;
  return sentences
    .map((raw) => {
      const sentence = raw.trim();
      if (!STALE_PRICING.test(sentence) && !/^The programme, currency and tax treatment depend/i.test(sentence)) return sentence;
      if (said) return "";
      said = true;
      return PRICES_SHOWN_SENTENCE;
    })
    .filter(Boolean)
    .join(" ")
    .replace(/^No\.\s+(?=Prices are shown)/, "Yes. ");
}

type PricedCopy = {
  intro: string[];
  sections: Array<{ heading: string; paragraphs?: string[]; bullets?: string[] }>;
  faqs: Array<{ question: string; answer: string }>;
  [key: string]: unknown;
};

export function uaePricedCopy<T extends PricedCopy>(copy: T): T {
  return {
    ...copy,
    intro: copy.intro.map(uaePricedText),
    sections: copy.sections.map((section) => ({
      ...section,
      paragraphs: section.paragraphs?.map(uaePricedText),
      bullets: section.bullets?.map(uaePricedText),
    })),
    faqs: copy.faqs.map((faq) =>
      /are prices shown|no price|why is there no/i.test(faq.question)
        ? { question: "Are prices shown for the UAE?", answer: `Yes. ${PRICES_SHOWN_SENTENCE}` }
        : { ...faq, answer: uaePricedText(faq.answer) },
    ),
  };
}

const STRUCTURAL_KEY = /^(href|url|src|slug|id|type|kind|variant|icon|anchor|image|imageUrl|alt|target|rel|className|tone|align|layout|brand|brandSlug|category|categorySlug|sku|name_key|key)$/i;
const IDENTIFIER_LIKE = /^[a-z0-9_:./#?&=%{}-]+$/i;

/**
 * Every piece of text inside a block of authored page content, cleaned for the UAE site: India-only
 * sentences dropped, place names swapped (see `uaeText`). Structural values (links, ids, types, image
 * paths) are never touched. A list entry whose question or text is gone altogether is removed, so no
 * empty question or bullet is left behind.
 */
export function uaeDeep<T>(value: T, key = ""): T {
  if (typeof value === "string") {
    if (/^(href|url)$/i.test(key) && value.startsWith("/")) return uaeHref(value) as unknown as T;
    if (STRUCTURAL_KEY.test(key) || IDENTIFIER_LIKE.test(value) || value.length < 4) return value;
    return uaeText(value, { closer: false }) as unknown as T;
  }
  if (Array.isArray(value)) {
    const kept = value
      .map((entry) => ({ entry, out: uaeDeep(entry, key) }))
      .filter(({ entry, out }) => {
        if (typeof entry === "string") return typeof out !== "string" || out.trim().length > 0;
        if (entry && typeof entry === "object") {
          const before = entry as Record<string, unknown>;
          const after = out as Record<string, unknown>;
          // A card, button or list entry that links to a page the UAE site does not have is dropped.
          if (typeof before.href === "string" && !uaeLinkable(before.href)) return false;
          return !["question", "answer", "text", "title", "heading", "label"].some(
            (field) => typeof before[field] === "string" && (before[field] as string).length > 3 && typeof after[field] === "string" && (after[field] as string).trim() === "",
          );
        }
        return true;
      });
    return kept.map(({ out }) => out) as unknown as T;
  }
  if (value && typeof value === "object" && !(value instanceof Date) && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, uaeDeep(v, k)])) as T;
  }
  return value;
}
