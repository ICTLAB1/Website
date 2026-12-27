import { regionForRender } from "@/lib/region-server";
import { getDisplayCurrency } from "@/lib/display-currency";
import { PartnerShowcase } from "@/components/marketing/partner-showcase";
import Link from "next/link";
import type { Metadata } from "next";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EnquiryBasket } from "@/components/enquiry/enquiry-basket";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { buildMetadata } from "@/lib/seo";
import { effectivePriceMinor } from "@/lib/money";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Enquiry Basket — Request an Enterprise Quote",
  description:
    "Build a multi-brand enquiry and request a single consolidated quotation covering every product, with GST invoicing and one purchase order.",
  path: "/enquiry",
  // Transactional page: useful to visitors, not to a search index.
  noIndex: true,
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

type PageProps = { searchParams: Promise<{ sku?: string | string[]; qty?: string | string[] }> };

/**
 * The product a visitor chose with "Get price & buy", read from the address and checked against the
 * catalogue. Anything that is not a live SKU is ignored and the page opens as it always did.
 */
async function presetFrom(params: Awaited<PageProps["searchParams"]>) {
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)?.trim();
  const sku = first(params.sku)?.toUpperCase();
  if (!sku || sku.length > 64 || !/^[A-Z0-9][A-Z0-9._/-]*$/.test(sku)) return null;
  const variant = await prisma.productVariant.findFirst({
    where: { sku, deletedAt: null, product: { status: "ACTIVE", deletedAt: null } },
    select: {
      sku: true,
      name: true,
      currency: true,
      licenceType: true,
      listPriceMinor: true,
      salePriceMinor: true,
      gstRatePercent: true,
      product: { select: { name: true, slug: true, purchaseMode: true, brand: { select: { name: true } } } },
    },
  });
  if (!variant) return null;
  const price = effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor);
  const showsPrice = price > 0 && variant.product.purchaseMode !== "ENQUIRY" && variant.licenceType !== "HARDWARE";
  const parsed = Number.parseInt(first(params.qty) ?? "", 10);
  return {
    quantity: Number.isFinite(parsed) ? Math.min(100000, Math.max(1, parsed)) : 1,
    line: {
      sku: variant.sku,
      productSlug: variant.product.slug,
      productName: variant.product.name,
      brandName: variant.product.brand.name,
      variantName: variant.name,
      unitPriceMinor: showsPrice ? price : null,
      currency: variant.currency,
      gstRatePercent: variant.gstRatePercent,
    },
  };
}

export default async function EnquiryPage({ searchParams }: PageProps) {
  const preset = await presetFrom(await searchParams);
  const user = await getSessionUser();

  // Prefill from the signed-in account only. Nothing here is trusted on submit;
  // the server revalidates every field.
  const company = user?.companyId
    ? await prisma.company.findUnique({
        where: { id: user.companyId },
        select: { name: true },
      })
    : null;

  const profile = user
    ? await prisma.user.findUnique({
        where: { id: user.id },
        select: { phone: true },
      })
    : null;

  return (
    <>
      <div className="container-page pb-16">
        <Breadcrumb
          items={[{ label: "Home", href: "/" }, { label: "Enquiry" }]}
        />

        <header className="mb-10 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl">Your enquiry</h1>
          <p className="mt-4 text-[17.5px] leading-relaxed text-ink-600">
            Add products from any brand to a single enquiry. We return one
            consolidated, itemised quotation covering all of them — which
            becomes one purchase order and one {regionForRender() === "AE" ? "invoice" : "GST invoice"}.
          </p>
          <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">
            Not sure which products you need?{" "}
            <Link
              href="/requirement"
              className="text-accent-700 underline underline-offset-2"
            >
              Describe the requirement instead
            </Link>{" "}
            — quantity, specification and timescale — and we will find them.
          </p>
        </header>

        <EnquiryBasket
          preset={preset}
          display={await getDisplayCurrency()}
          prefill={{
            contactName: user?.name ?? "",
            contactEmail: user?.email ?? "",
            companyName: company?.name ?? user?.companyName ?? "",
            phone: profile?.phone ?? "",
          }}
        />
      </div>
      <PartnerShowcase
        heading="Who you will be buying through"
        intro="Programme designations we hold, shown as each publisher issued them."
      />
    </>
  );
}
