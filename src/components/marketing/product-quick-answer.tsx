import { getDisplayCurrency } from "@/lib/display-currency";
import { headlineVariant } from "@/lib/catalogue/headline-price";
import { isAnnualPerUser, showPrice, statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { PRODUCT_FACTS } from "@/lib/content/product-facts";
import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import { effectivePriceMinor, formatMoney } from "@/lib/money";

/**
 * Who a product suits, by the catalogue category it sits in. One plain sentence per category, written
 * about the kind of buyer and not about any model, so it is true of every product under it.
 */
const WHO_SUITS: Record<string, string> = {
  networking: "It suits organisations building or upgrading office, branch or data-centre networks.",
  "infrastructure-hardware": "It suits businesses buying servers or data-centre equipment, quoted to the configuration they need.",
  servers: "It suits businesses buying servers or data-centre equipment, quoted to the configuration they need.",
  storage: "It suits businesses that need shared storage for their servers and applications.",
  workstations: "It suits design, engineering and video teams that need certified workstations.",
  "single-creative-apps": "It suits designers, editors and marketing teams who work in this one application.",
  "creative-suites": "It suits design and marketing teams who need several creative applications under one licence.",
  "document-workflow": "It suits teams that create, sign and share documents every day.",
  "microsoft-365-plans": "It suits organisations choosing Microsoft 365 licences for their staff.",
  "office-suites": "It suits people and offices that want the Office apps.",
  "desktop-os": "It suits businesses licensing Windows for their PCs or cloud desktops.",
  "server-os": "It suits businesses licensing Windows Server and the users or devices that connect to it.",
  "database-servers": "It suits businesses running SQL Server for their applications.",
  "cad-drafting": "It suits architects, engineers and drafting teams producing drawings and models.",
  "bim-collections": "It suits architecture, engineering and construction firms working in 3D.",
  "construction-management": "It suits construction, design and engineering teams planning and delivering projects.",
  "media-entertainment": "It suits studios and production teams working in 3D, animation and video.",
  "business-applications": "It suits organisations that use Microsoft's business, project and developer tools.",
  "productivity-collaboration": "It suits organisations that work together in Microsoft's cloud tools.",
  "email-collaboration": "It suits businesses that want email and collaboration tools on their own domain.",
  "crm-sales": "It suits sales and customer-service teams that need to manage customers in one place.",
  "finance-accounting": "It suits businesses that keep their accounts, invoices and GST filing in software.",
  "business-suites": "It suits businesses that run their operations in cloud business applications.",
  "endpoint-protection": "It suits businesses protecting their laptops, desktops and servers.",
  "security-endpoint": "It suits businesses protecting their email and devices.",
  "identity-access": "It suits businesses that manage who can sign in to their systems.",
  "analytics-bi": "It suits teams that turn business data into reports and dashboards.",
  "service-desk": "It suits support teams that handle customer tickets.",
  "cloud-subscriptions": "It suits businesses that run workloads on Microsoft Azure.",
};

/** Where the category sentence would be wrong for one product: the home plans, the add-on and the apps-only plans. */
const WHO_SUITS_BY_PRODUCT: Record<string, string> = {
  "microsoft-365-personal": "It is a home plan for one person, not a business plan.",
  "microsoft-365-family": "It is a home plan for a household, not a business plan.",
  "microsoft-office-home-2024": "It is meant for personal and home use, not for business.",
  "microsoft-365-copilot": "It suits organisations that already hold an eligible Microsoft 365 plan and want to add Copilot.",
  "microsoft-365-apps-for-business": "It suits people who need the installed Office apps but already have email elsewhere.",
  "microsoft-365-apps-for-enterprise": "It suits organisations that need the installed Office apps but have email elsewhere.",
};

const FALLBACK_WHO = "It suits businesses that buy through an authorised channel with a GST invoice.";

/**
 * "X is Fortinet's range for web application firewall" reads badly; the same fact reads as
 * "X is Fortinet's web application firewall (WAF) range". The acronym comes from the category's own name.
 */
export function tidyRangeSentence(sentence: string, categoryName?: string | null): string {
  const match = sentence.match(/^(.+? is (?:part of )?[^']+?'s) range for (.+?)\.?$/);
  if (!match) return sentence;
  let subject = match[2]!;
  const acronym = categoryName?.match(/^(.*?)\s*\(([A-Z0-9]{2,6})\)$/);
  if (acronym && acronym[1]!.toLowerCase() === subject.toLowerCase()) subject = `${subject} (${acronym[2]})`;
  return `${match[1]} ${subject} range.`;
}

type Input = {
  slug: string;
  name: string;
  brandName: string;
  shortDescription: string;
  categorySlug: string;
  categoryName?: string | null;
  variants: { listPriceMinor: number; salePriceMinor: number | null; gstRatePercent: number; termMonths: number | null; seats: number; name: string }[];
} & Parameters<typeof isQuoteOnly>[0];

/** The text of the quick answer: what it is, who it suits, and the price + GST or "quote on request". */
export function productQuickAnswer(product: Input, display?: PriceDisplay): string {
  const desc = product.shortDescription.trim().replace(/\s+/g, " ");
  const what = desc.toLowerCase().startsWith(product.name.toLowerCase().slice(0, 12)) || desc.toLowerCase().startsWith(product.brandName.toLowerCase())
    ? desc
    : `${product.name}: ${desc}`;
  const sentence1 = tidyRangeSentence(/[.!?]$/.test(what) ? what : `${what}.`, product.categoryName);
  const facts = PRODUCT_FACTS[product.slug];

  const best = isQuoteOnly(product)
    ? undefined
    : (() => {
        const variant = headlineVariant<Input["variants"][number]>(product.variants);
        return variant ? { variant, price: effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) } : undefined;
      })();
  const price = best && display && !statesTaxSeparately(display)
    ? `Price: from ${showPrice(best.price, best.variant.gstRatePercent, display)}${isAnnualPerUser(best.variant) ? " /user/year" : ""}, converted from our rupee price list.`
    : best
    ? `Price in India: from ${formatMoney(best.price)}${isAnnualPerUser(best.variant) ? " /user/year" : ""} + ${best.variant.gstRatePercent}% GST, invoiced with GST.`
    : "Price: quote on request, invoiced with GST.";

  return [facts ? facts.quickAnswer : sentence1, facts ? "" : (WHO_SUITS_BY_PRODUCT[product.slug] ?? WHO_SUITS[product.categorySlug] ?? FALLBACK_WHO), price].filter(Boolean).join(" ");
}

/** The quick answer block, in the same form as the hand-written ones, for a product page that has none. */
export async function ProductQuickAnswer({ product }: { product: Input }) {
  const display = await getDisplayCurrency();
  return (
    <section aria-label="Quick answer" className="mt-6 max-w-3xl rounded-(--radius-lg) border border-line bg-surface-muted p-5">
      <p className="text-label font-semibold uppercase tracking-[0.12em] text-accent-700">Quick answer</p>
      <p className="mt-2 text-[18.5px] leading-relaxed text-graphite-900">{productQuickAnswer(product, display)}</p>
    </section>
  );
}
