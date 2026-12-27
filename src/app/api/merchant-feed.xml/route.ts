import { publicVariantWhere } from "@/lib/catalogue/audience";
import { headlinePriceMinor } from "@/lib/catalogue/headline-price";
import { prisma } from "@/lib/db";
import { effectivePriceMinor } from "@/lib/money";
import { isQuoteOnly } from "@/lib/catalogue/quote-only";
import { absoluteUrl } from "@/lib/seo";
import { isUae } from "@/lib/region-server";

/**
 * Google Merchant Center product feed (RSS 2.0, Google Shopping namespace).
 *
 * Software only: hardware is quoted per configuration and has its own Merchant category.
 * A <g:price> is written only where the product page itself shows a fixed price, as the
 * lowest public option in rupees before GST (the figure the page leads with). A product
 * with no fixed price is still listed, with no price element, so it is never given one.
 * Product structured data is deliberately not on the pages; this feed is the separate
 * channel for Shopping.
 */
export const dynamic = "force-dynamic";

const escapeXml = (value: string) =>
  value.replace(/[<>&'"]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[char]!);

const tag = (name: string, value: string) => `<${name}>${escapeXml(value)}</${name}>`;

export async function GET() {
  // The feed carries rupee prices for the Indian site; the UAE site is quote-only and has no feed.
  if (await isUae()) return new Response("Not found", { status: 404 });
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE", deletedAt: null, formFactor: null },
    orderBy: { slug: "asc" },
    select: {
      slug: true,
      name: true,
      shortDescription: true,
      imageUrl: true,
      brand: { select: { name: true } },
      variants: { where: publicVariantWhere, select: { listPriceMinor: true, salePriceMinor: true, termMonths: true, seats: true, isDefault: true } },
    },
  });

  const items = products.map((product) => {
    const prices = product.variants
      .map((variant) => effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor))
      .filter((price) => price > 0)
      .sort((a, b) => a - b);
    const headline = headlinePriceMinor(product.variants);
    const fixedPrice = prices.length > 0 && !isQuoteOnly(product) ? (headline ?? prices[0]!) : null;
    const lines = [
      tag("g:id", product.slug),
      tag("g:title", product.name.slice(0, 150)),
      tag("g:description", (product.shortDescription || product.name).slice(0, 5000)),
      tag("g:link", absoluteUrl(`/products/${product.slug}`)),
      ...(product.imageUrl ? [tag("g:image_link", absoluteUrl(product.imageUrl))] : []),
      ...(fixedPrice ? [tag("g:price", `${(fixedPrice / 100).toFixed(2)} INR`)] : []),
      tag("g:availability", "in_stock"),
      tag("g:brand", product.brand.name),
      tag("g:condition", "new"),
      tag("g:google_product_category", "Software > Computer Software"),
      tag("g:identifier_exists", "no"),
    ];
    return `    <item>\n${lines.map((line) => `      ${line}`).join("\n")}\n    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    ${tag("title", "TechZoid Technologies")}
    ${tag("link", absoluteUrl("/"))}
    ${tag("description", "Software licences supplied in India with a GST invoice.")}
${items.join("\n")}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
