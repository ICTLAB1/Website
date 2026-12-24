import { currentPartnerLabel, type PartnerFields } from "@/lib/brand-partner";
import { headlineVariant } from "@/lib/catalogue/headline-price";
import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import { effectivePriceMinor, formatMoney } from "@/lib/money";
import { isAnnualPerUser } from "@/lib/price-display";

/**
 * The meta description of a product or product-led article, with the catalogue price in it.
 *
 * Three parts, in the order a searcher wants them:
 *   1. the answer: "<Product> price in India: ₹X /user/year + 18% GST." ("price on request" where no price is listed);
 *   2. one trust line: "<partner label> · GST invoice · Delhi." The partner label is the brand's own designation,
 *      printed only while the site may state it (`currentPartnerLabel`); with none, "GST invoice · Delhi.";
 *   3. an action: "Get a written quote today."
 *
 * The price is the cheapest public variant, the same rule the page itself uses. Between 140 and 155 characters:
 * the richest wording that fits is chosen, and the optional parts are dropped, last first, until it does.
 *
 * // TODO: customer count, years in business and delivery times are NOT used here. Add them only once the owner
 * // supplies them (ask Abhinav); never invent one.
 */
export const SNIPPET_MIN = 140;
export const SNIPPET_MAX = 155;

type SnippetProduct = {
  name: string;
  variants: { listPriceMinor: number; salePriceMinor: number | null; gstRatePercent: number; termMonths: number | null; seats: number; name: string; isDefault?: boolean }[];
} & Parameters<typeof isQuoteOnly>[0];

/**
 * Joins the parts into the best wording that fits 155 characters.
 *
 * The trust line and the action come first: the fullest trust line, then the fuller action, are kept before any
 * optional sentence is added, and the optional sentences (longest first) are added only while there is room.
 * If nothing fits, the shortest wording is used.
 */
export function composeSnippet(lead: string, credential: string | null, extra: string | null): string {
  const trusts = [
    ...(credential ? [`${credential} · GST invoice · Delhi.`, `${credential} · GST invoice.`] : []),
    "GST invoice · Delhi.",
    "GST invoice.",
  ];
  const actions = ["Get a written quote today.", "Get a quote today."];
  const extras = extra ? [extra, extra.includes("licence") ? "Genuine licence." : "Genuine product.", "Supplied in India.", ""] : [""];
  const all: string[] = [];
  for (const t of trusts) {
    for (const a of actions) {
      for (const e of extras) {
        const text = [lead, e, t, a].filter(Boolean).join(" ");
        all.push(text);
        if (text.length <= SNIPPET_MAX) return text;
      }
    }
  }
  return all.sort((x, y) => x.length - y.length)[0]!;
}

/** "₹1,07,000 /user/year + 18% GST", or "price on request": the catalogue price as the snippet words it. */
export function priceLabel(product: SnippetProduct): string {
  const best = isQuoteOnly(product)
    ? undefined
    : (() => {
        const variant = headlineVariant<SnippetProduct["variants"][number]>(product.variants);
        return variant ? { variant, price: effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) } : undefined;
      })();
  return best
    ? `${formatMoney(best.price)}${isAnnualPerUser(best.variant) ? " /user/year" : ""} + ${best.variant.gstRatePercent}% GST`
    : "price on request";
}

export function priceSnippet(product: SnippetProduct, displayName: string, kind: "software" | "hardware", credential: string | null): string {
  const lead = `${displayName} price in India: ${priceLabel(product)}.`;
  return composeSnippet(lead, credential, `Genuine ${kind === "hardware" ? "product" : "licence"}, supplied in India.`);
}

/** The amount alone, "₹1,07,000", or null where the product is quoted on request. */
export function priceAmount(product: SnippetProduct): string | null {
  const label = priceLabel(product);
  return label === "price on request" ? null : label.split(" ")[0]!;
}

const TITLE_MAX = 60;

/**
 * A title that opens with the search phrase, then the price or the year, then the site name.
 *
 * "Windows Server 2025 Standard Price in India: ₹12,523 + GST | TechZoid". The stored price is used as it is and never
 * rounded; where it does not fit in sixty characters the shorter "Price in India" form is used. A product quoted on request
 * has no price to show, so it takes that form. No year is ever put in a title.
 */
export function priceTitle(phrase: string, product: SnippetProduct): string {
  const amount = priceAmount(product);
  const rungs = [
    ...(amount ? [`${phrase} Price in India: ${amount} + GST | TechZoid`, `${phrase} Price: ${amount} + GST | TechZoid`] : []),
    `${phrase} Price in India | TechZoid`,
    `${phrase} Price | TechZoid`,
  ];
  return rungs.find((title) => title.length <= TITLE_MAX) ?? rungs[rungs.length - 1]!;
}

/**
 * The credential for a brand's trust line: the brand's own partner designation while the site may state it
 * (Microsoft Solutions Partner, Adobe Certified Reseller), and for Autodesk the plain "Autodesk reseller" the site
 * already uses everywhere. No designation for any other brand: the line is then "GST invoice · Delhi.".
 */
export function credentialFor(brand: (PartnerFields & { slug: string; name?: string }) | null | undefined): string | null {
  const label = currentPartnerLabel(brand);
  // A bare "Partner" says nothing about what kind, so it is not printed in a search result ("Zoho Partner" is not a designation).
  if (label && label.trim().toLowerCase() === "partner") return null;
  // The stored label can be just "Solutions Partner"; in a search result it needs the brand: "Microsoft Solutions Partner".
  if (label) return brand?.name && !label.toLowerCase().includes(brand.name.toLowerCase()) ? `${brand.name} ${label}` : label;
  return brand?.slug === "autodesk" ? "Autodesk reseller" : null;
}
