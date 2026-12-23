import { composeSnippet, credentialFor, priceAmount, priceLabel } from "@/lib/catalogue/price-snippet";
import { getProductBySlug } from "@/lib/queries/catalogue";

/**
 * Search-result wording for the articles that are about a priced product.
 *
 * The description opens with the answer (the product and its catalogue price), then the trust line, then the action,
 * the same shape as a product page. The prices are read from the catalogue when the page is requested, so the snippet
 * can never disagree with the page or go stale. An article with no single product behind it keeps its own excerpt.
 *
 * Titles are given only for articles whose title was not changed in the cannibalization release (#151); for the
 * others only the description changes.
 */
type Price = { full: string; amount: string };

type Entry = {
  products: string[];
  lead: (p: Price[]) => string;
  /** Title candidates, best first; the first of sixty characters or fewer is used. Omit to leave the title alone. */
  titles?: (p: Price[]) => string[];
};

const yr = "per user/year + 18% GST";

export const BLOG_SNIPPETS: Record<string, Entry> = {
  // Titles of these five were set in #151 and are left as they are.
  // Part C of Prompt 26 gives these three a title of their own; the heading is set by the 2026-12 page-one-push migration.
  "autocad-subscription-price-in-india": {
    products: ["autocad"],
    lead: ([a]) => `AutoCAD price in India: ${a!.full}.`,
    titles: ([a]) => [`AutoCAD Price in India: ${a!.amount}/yr + GST | TechZoid`, "AutoCAD Price in India: Subscription Price | TechZoid", "AutoCAD Price in India | TechZoid"],
  },
  "adobe-creative-cloud-price-in-india": { products: ["adobe-creative-cloud-all-apps-teams"], lead: ([a]) => `Adobe Creative Cloud price in India: ${a!.full}.` },
  "what-is-microsoft-365-plans-apps-price-india": {
    products: ["microsoft-365-business-basic", "microsoft-365-business-standard", "microsoft-365-business-premium"],
    lead: ([a, b, c]) => `Microsoft 365 (M365) price in India: Basic ${a!.amount}, Standard ${b!.amount}, Premium ${c!.amount} ${yr}.`,
    titles: () => ["Microsoft 365 (M365) Plans & Office 365 Price | TechZoid", "Microsoft 365 (M365) Plans & Price | TechZoid"],
  },
  "microsoft-365-business-standard-price-in-india": {
    products: ["microsoft-365-business-standard"],
    lead: ([a]) => `Microsoft 365 Business Standard from ${a!.full}: how to buy and license it.`,
  },
  "microsoft-365-business-basic-price-in-india": {
    products: ["microsoft-365-business-basic"],
    lead: ([a]) => `Microsoft 365 Business Basic from ${a!.full}: what you get, its limits and when to move up.`,
  },
  "microsoft-365-business-premium-price-in-india": {
    products: ["microsoft-365-business-premium"],
    lead: ([a]) => `Microsoft 365 Business Premium from ${a!.full}: how to buy it and the two ways to pay.`,
  },

  // Titles free to change.
  "autocad-vs-autocad-lt": {
    products: ["autocad", "autocad-lt"],
    lead: ([a, b]) => `AutoCAD vs AutoCAD LT: ${a!.amount} vs ${b!.amount} ${yr}.`,
    titles: ([a, b]) => [`AutoCAD vs AutoCAD LT Price: ${a!.amount} vs ${b!.amount} | TechZoid`, "AutoCAD vs AutoCAD LT: Which to Buy? | TechZoid"],
  },
  "windows-server-2025-core-licence-price-in-india": {
    products: ["windows-server-2025-standard"],
    lead: ([a]) => `Windows Server 2025 core licence price in India: ${a!.full}.`,
    titles: ([a]) => [`Windows Server 2025 Core Licence Price: ${a!.amount} + GST | TechZoid`, "Windows Server 2025 Core Licence Price | TechZoid"],
  },
  "windows-server-2025-licensing-explained": {
    products: ["windows-server-2025-standard"],
    lead: ([a]) => `Windows Server 2025 licensing explained: Standard from ${a!.full}.`,
    titles: () => ["Windows Server 2025 License: Cores, CALs, Price | TechZoid", "Windows Server 2025 License Explained | TechZoid"],
  },
  "windows-11-pro-upgrade-licence-price-in-india": {
    products: ["windows-11-pro-upgrade"],
    lead: ([a]) => `Windows 11 Pro upgrade licence price in India: ${a!.full}.`,
  },
  "adobe-premiere-pro-price-in-india": {
    products: ["adobe-premiere-pro-teams"],
    lead: ([a]) => `Premiere Pro subscription price in India: ${a!.full}, with GST and renewals explained.`,
    titles: () => ["Premiere Pro Subscription Price in India | TechZoid", "Premiere Pro Price in India | TechZoid"],
  },
  "microsoft-office-ltsc-2024-vs-microsoft-365": {
    products: ["microsoft-office-ltsc-professional-plus-2024", "microsoft-365-business-standard"],
    lead: ([a, b]) => `Office LTSC 2024 vs Microsoft 365: ${a!.amount} once vs ${b!.amount} a year, + 18% GST.`,
  },
  "revit-vs-autocad": { products: ["revit", "autocad"], lead: ([a, b]) => `Revit vs AutoCAD: ${a!.amount} vs ${b!.amount} ${yr}.` },
  "zoho-pricing-in-india-how-it-works": {
    products: ["zoho-workplace"],
    lead: ([a]) => `Zoho Workplace pricing in India: ${a!.full}.`,
    titles: () => ["Zoho Workplace Pricing in India: Plans & Cost | TechZoid", "Zoho Workplace Pricing in India | TechZoid"],
  },
  "zoho-mail-price-plans-and-setup-india": { products: ["zoho-mail"], lead: ([a]) => `Zoho Mail price in India: ${a!.full}, with plans and setup explained.` },
  "microsoft-365-business-standard-vs-business-premium": {
    products: ["microsoft-365-business-standard", "microsoft-365-business-premium"],
    lead: ([a, b]) => `Microsoft 365 Business Standard vs Premium: ${a!.amount} vs ${b!.amount} ${yr}.`,
  },
  "microsoft-365-business-basic-vs-standard-vs-premium": {
    products: ["microsoft-365-business-basic", "microsoft-365-business-standard", "microsoft-365-business-premium"],
    lead: ([a, b, c]) => `Microsoft 365 Basic vs Standard vs Premium: ${a!.amount}, ${b!.amount}, ${c!.amount} ${yr}.`,
  },
  "microsoft-365-e3-vs-e5-for-indian-businesses": {
    products: ["microsoft-365-e3", "microsoft-365-e5"],
    lead: ([a, b]) => `Microsoft 365 E3 vs E5: ${a!.amount} vs ${b!.amount} ${yr}.`,
  },
};

/** The description (and, where allowed, the title) for an article, or null to keep its own. */
export async function blogSnippet(slug: string): Promise<{ description: string; title?: string } | null> {
  const entry = BLOG_SNIPPETS[slug];
  if (!entry) return null;
  const products = await Promise.all(entry.products.map((product) => getProductBySlug(product)));
  // Every product must be listed with a price; otherwise the article keeps its own wording.
  const prices: Price[] = [];
  for (const product of products) {
    const amount = product ? priceAmount(product) : null;
    if (!product || !amount) return null;
    prices.push({ full: priceLabel(product), amount });
  }
  const credential = credentialFor(products[0]!.brand);
  return {
    description: composeSnippet(entry.lead(prices), credential, "Genuine licences, supplied in India."),
    ...(entry.titles ? { title: entry.titles(prices).find((t) => t.length <= 60) ?? entry.titles(prices).at(-1)! } : {}),
  };
}

/**
 * Search-result titles for articles whose heading is longer than a title tag should be (Prompt 27). The heading
 * stays on the page; this is the title in the search result, under sixty characters and ending "| TechZoid".
 */
export const BLOG_META_TITLES: Record<string, string> = {
  "secure-business-email-providers-india": "Most Secure Business Email India | TechZoid",
  "what-is-a-digital-licence": "Digital Licence vs Product Key: The Difference | TechZoid",
  "what-is-cad-software-types-and-uses-india": "What Is CAD Software? Types and Uses in India | TechZoid",
  "microsoft-copilot-pro-subscription-india": "Microsoft Copilot Pro Subscription India | TechZoid",
  // Prompt 28, F4.
  "microsoft-365-vs-office-365-what-changed": "Microsoft 365 vs Office 365: What Changed | TechZoid",
  "copilot-for-microsoft-365-vs-copilot-pro": "Copilot for Microsoft 365 vs Copilot Pro | TechZoid",
  "microsoft-new-commerce-nce-microsoft-365-renewal": "Microsoft NCE: Your Microsoft 365 Renewal | TechZoid",
  // Prompt 29, G3.
  "adobe-firefly-for-business-india-creative-cloud": "Adobe Firefly for Business in India | TechZoid",
  // Prompt 29, H4.
  "best-cad-cam-software-india-manufacturers": "Best CAD/CAM Software for Indian Makers | TechZoid",
  "3d-design-software-compared": "3D Design Software Compared | TechZoid",
  "autocad-subscription-toolsets-included": "AutoCAD Subscription: Seven Toolsets | TechZoid",
  // Prompt 29, H3.
  "autocad-lifetime-licence-or-older-version": "AutoCAD Lifetime Licence or Older Version? | TechZoid",
};
