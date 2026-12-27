import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { InternationalBuyForm } from "@/components/catalogue/international-buy-form";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { effectivePriceMinor } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";
import { getDisplayCurrency } from "@/lib/display-currency";
import { getSiteConfig } from "@/lib/site-config";
import { overseasCountries } from "@/lib/countries";
import { isDirectlyPurchasable } from "@/lib/catalogue/audience";
import { internationalCheckoutAvailable } from "@/lib/international-availability";
import { overseasCurrencyFor, overseasUnitPriceMinor, INTERNATIONAL_FEE_PERCENT } from "@/lib/international-checkout";
import { quoteHrefForBuyParams } from "@/lib/checkout";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Buy online from outside India",
  description: "Pay by card for a licence if you are buying from outside India.",
  path: "/buy/international",
  noIndex: true,
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

type PageProps = { searchParams: Promise<{ sku?: string | string[]; qty?: string | string[] }> };

/**
 * Card checkout for buyers outside India.
 *
 * Reachable only when Stripe is configured and a USD or AED rate is set; otherwise the visitor is sent to
 * the quote request for the same SKU, so the route never shows a form that cannot work.
 */
export default async function InternationalBuyPage({ searchParams }: PageProps) {
  const params = await searchParams;
  if (!(await internationalCheckoutAvailable())) redirect(quoteHrefForBuyParams(params));

  const raw = Array.isArray(params.sku) ? params.sku[0] : params.sku;
  const sku = raw?.trim().toUpperCase();
  if (!sku || sku.length > 64 || !/^[A-Z0-9][A-Z0-9._/-]*$/.test(sku)) notFound();

  const variant = await prisma.productVariant.findFirst({
    where: {
      sku,
      deletedAt: null,
      product: { status: "ACTIVE", deletedAt: null, purchaseMode: { in: ["DIRECT", "BOTH"] } },
    },
    select: {
      sku: true,
      name: true,
      audience: true,
      listPriceMinor: true,
      salePriceMinor: true,
      product: { select: { name: true, slug: true, brand: { select: { name: true } } } },
    },
  });
  if (!variant || !isDirectlyPurchasable(variant.audience)) notFound();

  const unitInr = effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor);
  if (unitInr <= 0) notFound();

  const [{ currency: displayCurrency }, config, user] = await Promise.all([
    getDisplayCurrency(),
    getSiteConfig(),
    getSessionUser(),
  ]);
  // Reading prices in rupees means buying by quotation: card checkout opens only in dollars or dirhams.
  if (displayCurrency === "INR") redirect(quoteHrefForBuyParams(params));
  const currency = overseasCurrencyFor(displayCurrency, config.rates);
  const unitMinor = currency ? overseasUnitPriceMinor(unitInr, currency, config.rates) : null;
  if (!currency || unitMinor == null) redirect(quoteHrefForBuyParams(params));

  const rawQty = Number.parseInt((Array.isArray(params.qty) ? params.qty[0] : params.qty) ?? "1", 10);
  const initialQuantity = Number.isFinite(rawQty) ? Math.min(10000, Math.max(1, rawQty)) : 1;

  return (
    <div className="container-page pb-16">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: variant.product.name, href: `/products/${variant.product.slug}` },
          { label: "Buy online" },
        ]}
      />
      <div className="mx-auto max-w-2xl">
        <header className="mb-8">
          <h1 className="text-3xl sm:text-[2.15rem]">Buy online from outside India</h1>
          <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">
            For {variant.product.brand.name} licensing, paid by card. A {INTERNATIONAL_FEE_PERCENT}% international
            payment processing fee is added to the order and shown before you pay. Buying for a larger team, or need
            several products on one quotation?{" "}
            <Link href="/enquiry" className="text-accent-700 underline underline-offset-2">
              Request an enterprise quote
            </Link>{" "}
            instead.
          </p>
        </header>
        <InternationalBuyForm
          sku={variant.sku}
          productName={variant.product.name}
          variantName={variant.name}
          unitPriceMinor={unitMinor}
          currency={currency}
          countries={overseasCountries()}
          initialQuantity={initialQuantity}
          prefill={{ contactName: user?.name ?? "", contactEmail: user?.email ?? "", companyName: user?.companyName ?? "", phone: "" }}
        />
      </div>
    </div>
  );
}
