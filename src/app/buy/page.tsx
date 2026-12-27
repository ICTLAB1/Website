import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { BuyNowForm } from "@/components/catalogue/buy-now-form";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { effectivePriceMinor } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";
import { availablePaymentGateways } from "@/lib/payments/config";
import { ONLINE_CHECKOUT_ENABLED, quoteHrefForBuyParams } from "@/lib/checkout";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Place an order",
  description: "Order a licence against your purchase order.",
  path: "/buy",
  noIndex: true,
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

type PageProps = { searchParams: Promise<{ sku?: string | string[]; qty?: string | string[]; quantity?: string | string[] }> };

/**
 * Direct purchase.
 *
 * Reachable only for a SKU whose product permits direct purchase. An
 * enquiry-only or zero-priced SKU 404s here, and the API enforces the same rule
 * independently — the page check is for the customer's benefit, not the
 * security boundary.
 */
export default async function BuyPage({ searchParams }: PageProps) {
  const params = await searchParams;
  /*
   * Until online payment exists, a visitor who lands here (an old link, a bookmark, a search result)
   * goes to the quote request for the same SKU, with the quantity they had chosen. See `lib/checkout`.
   */
  if (!ONLINE_CHECKOUT_ENABLED) redirect(quoteHrefForBuyParams(params));
  const raw = Array.isArray(params.sku) ? params.sku[0] : params.sku;
  const sku = raw?.trim().toUpperCase();
  // A SKU is letters, digits and a few separators. Anything else (a NUL byte, say) is not one,
  // and used to reach the database as given and answer 500.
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
      currency: true,
      listPriceMinor: true,
      salePriceMinor: true,
      gstRatePercent: true,
      product: { select: { name: true, slug: true, brand: { select: { name: true } } } },
    },
  });
  if (!variant) notFound();

  const unitPriceMinor = effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor);
  // A zero price means the product is quoted in practice, whatever its mode.
  if (unitPriceMinor <= 0) notFound();

  const user = await getSessionUser();
  const [company, profile, gateways] = await Promise.all([
    user?.companyId
      ? prisma.company.findUnique({ where: { id: user.companyId }, select: { name: true } })
      : Promise.resolve(null),
    user
      ? prisma.user.findUnique({ where: { id: user.id }, select: { phone: true } })
      : Promise.resolve(null),
    // Decided on the server. The form offers the card option only when at
    // least one gateway is genuinely usable, so a customer is never shown a
    // button that cannot work.
    availablePaymentGateways(),
  ]);
  const cardPayments = gateways.length > 0;

  return (
    <div className="container-page pb-16">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: variant.product.name, href: `/products/${variant.product.slug}` },
          { label: "Order" },
        ]}
      />

      <div className="mx-auto max-w-2xl">
        <header className="mb-8">
          <h1 className="text-3xl sm:text-[2.15rem]">Place an order</h1>
          <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">
            For {variant.product.brand.name} licensing
            {cardPayments ? ", paid by card or against a purchase order" : " bought against a purchase order"}
            . Buying for a larger team, or need several products on one quotation?{" "}
            <Link href="/enquiry" className="text-accent-700 underline underline-offset-2">
              Request an enterprise quote
            </Link>{" "}
            instead.
          </p>
        </header>

        <BuyNowForm
          sku={variant.sku}
          productName={variant.product.name}
          variantName={variant.name}
          unitPriceMinor={unitPriceMinor}
          gstRatePercent={variant.gstRatePercent}
          currency={variant.currency}
          cardPaymentsAvailable={cardPayments}
          gateways={gateways}
          prefill={{
            contactName: user?.name ?? "",
            contactEmail: user?.email ?? "",
            companyName: company?.name ?? user?.companyName ?? "",
            phone: profile?.phone ?? "",
          }}
        />
      </div>
    </div>
  );
}
