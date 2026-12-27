import Link from "next/link";

import { ProductPhoto } from "@/components/catalogue/product-photo";
import { SpecTable } from "@/components/catalogue/spec-table";
import { BrandLogoFrame } from "@/components/catalogue/brand-logo-frame";
import { QuickEnquiry } from "@/components/enquiry/quick-enquiry";
import { ProductGrid } from "@/components/marketing/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section-header";
import { productImageAlt } from "@/lib/catalogue/image-alt";
import { brandHubPath } from "@/lib/brand-hubs";
import { UAE_CONTACT } from "@/lib/region";
import { uaeText } from "@/lib/uae-wording";

type UaeProduct = {
  slug: string;
  name: string;
  shortDescription: string;
  imageUrl: string | null;
  formFactor: Parameters<typeof ProductPhoto>[0]["formFactor"];
  brand: { name: string; slug: string; logoUrl: string | null };
  category: { name: string };
  specs: Array<{ id: string; label: string; value: string }>;
};

/**
 * A product on the UAE site: what it is, a clear way to ask for a price, and nothing that only applies in
 * India. There is no price anywhere on it, in the markup or in the structured data; every product is
 * quoted in AED on request, and the quotation excludes the 5% UAE VAT.
 */
export function UaeProductPage({
  product,
  related,
  hardware,
}: {
  product: UaeProduct;
  related: Parameters<typeof ProductGrid>[0]["products"];
  hardware: boolean;
}) {
  const description = uaeText(product.shortDescription);
  return (
    <div className="container-page pb-16">
      <span hidden data-product-name={product.name} />
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: product.brand.name, href: brandHubPath(product.brand.slug) },
          { label: product.name },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
        <div className="min-w-0">
          <Link
            href={`/brands/${product.brand.slug}`}
            className="text-[15px] font-semibold uppercase tracking-wide text-accent-700 hover:underline"
          >
            {product.brand.name}
          </Link>
          <h1 className="mt-3 text-3xl leading-tight sm:text-[2.35rem]">{product.name}</h1>
          <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-ink-600">{description}</p>

          {hardware && product.imageUrl ? (
            <div className="mt-8 rounded-(--radius-lg) border border-line p-6">
              <ProductPhoto
                src={product.imageUrl}
                formFactor={product.formFactor}
                alt={productImageAlt(product as never)}
                ratio="16/10"
                sizes="(min-width: 1024px) 46rem, 92vw"
                priority
              />
            </div>
          ) : hardware ? (
            <div className="mt-8">
              <BrandLogoFrame brandName={product.brand.name} logoUrl={product.brand.logoUrl} productName={product.name} ratio="16/10" />
            </div>
          ) : null}

          {product.specs.length > 0 ? (
            <section className="mt-10">
              <h2 className="text-section">Specifications</h2>
              <div className="mt-4">
                <SpecTable specs={product.specs} />
              </div>
            </section>
          ) : null}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-(--radius-lg) border border-line bg-white p-6 shadow-sm">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-ink-600">Price</p>
            <p className="mt-1 text-2xl font-semibold text-graphite-900">Request a quote in AED</p>
            <p className="mt-2 text-meta text-ink-600">
              Prices are quoted in AED and exclude {UAE_CONTACT.vatPercent}% UAE VAT.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href="#quote">Request a quote</ButtonLink>
              <ButtonLink
                href={`https://wa.me/${UAE_CONTACT.whatsappDigits}?text=${encodeURIComponent(`Hi TechZoid, I'd like a quote in AED for ${product.name}`)}`}
                variant="outline"
              >
                WhatsApp
              </ButtonLink>
            </div>
            <p className="mt-4 text-meta text-ink-600">
              Call {UAE_CONTACT.phoneDisplay} · {UAE_CONTACT.hours}
            </p>
          </div>
        </aside>
      </div>

      <div id="quote" className="scroll-mt-32">
        <QuickEnquiry
          bulk
          contained={false}
          subject={product.name}
          source="product_page"
          heading={`Request a quote in AED for ${product.name}`}
        />
      </div>

      {related.length > 0 ? (
        <section className="mt-16">
          <SectionHeader
            title="Related products"
            description={`Other ${product.category.name.toLowerCase()} and ${product.brand.name} products.`}
            as="h2"
          />
          <ProductGrid products={related} />
        </section>
      ) : null}
    </div>
  );
}
