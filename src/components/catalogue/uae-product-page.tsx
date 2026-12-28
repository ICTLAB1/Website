import { brandPagePath } from "@/lib/brand-hubs";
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
import { effectivePriceMinor } from "@/lib/money";
import { showPrice, type PriceDisplay } from "@/lib/price-display";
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
  variants: Array<{
    id: string;
    name: string;
    termMonths: number | null;
    seats: number;
    listPriceMinor: number;
    salePriceMinor: number | null;
    gstRatePercent: number;
  }>;
};

/** Spec rows written for the Indian site: the invoice row is restated for the UAE, others are cleaned. */
function uaeSpecs(specs: UaeProduct["specs"]): UaeProduct["specs"] {
  return specs
    .map((spec) =>
      /GST|rupee/i.test(spec.value)
        ? /invoice|tax|price/i.test(spec.label)
          ? { ...spec, value: `VAT invoice, prices excluding ${UAE_CONTACT.vatPercent}% UAE VAT` }
          : { ...spec, value: uaeText(spec.value, { closer: false }) }
        : spec,
    )
    .filter((spec) => spec.value.trim() !== "");
}

const UAE_QUOTE_CONFIRM = "A written quotation confirms the final price.";

/**
 * A product on the UAE site: what it is, its price in dirhams (the same figure the Indian site shows when it is
 * read in AED), a clear way to ask for a quotation, and nothing that only applies in India. There is no
 * structured-data price: the page carries no Offer. With no AED rate set it falls back to quote-only.
 */
export function UaeProductPage({
  product,
  related,
  hardware,
  display,
}: {
  product: UaeProduct;
  related: Parameters<typeof ProductGrid>[0]["products"];
  hardware: boolean;
  /** Present when the AED rate is set: the prices are shown in dirhams, as on the Indian site's AED view. */
  display?: PriceDisplay;
}) {
  const priced = display
    ? product.variants
        .map((variant) => ({ variant, minor: effectivePriceMinor(variant.listPriceMinor, variant.salePriceMinor) }))
        .filter((row) => row.minor > 0)
    : [];
  const from = priced.length > 0 ? Math.min(...priced.map((row) => row.minor)) : null;
  const fromGst = priced.find((row) => row.minor === from)?.variant.gstRatePercent ?? 0;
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
            href={brandPagePath(product.brand.slug)}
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
                <SpecTable specs={uaeSpecs(product.specs)} />
              </div>
            </section>
          ) : null}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-(--radius-lg) border border-line bg-white p-6 shadow-sm">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-ink-600">Price</p>
            {from != null && display ? (
              <>
                <p className="mt-1 text-2xl font-semibold text-graphite-900">
                  {priced.length > 1 ? "From " : ""}
                  {showPrice(from, fromGst, display)}
                </p>
                <p className="mt-2 text-meta text-ink-600">
                  Prices exclude {UAE_CONTACT.vatPercent}% UAE VAT. {UAE_QUOTE_CONFIRM}
                </p>
                {priced.length > 1 ? (
                  <ul className="mt-4 divide-y divide-line border-y border-line text-[15px]">
                    {priced.map(({ variant, minor }) => (
                      <li key={variant.id} className="flex items-baseline justify-between gap-4 py-2">
                        <span className="min-w-0 text-ink-700">{variant.name}</span>
                        <span className="shrink-0 font-semibold text-graphite-900">{showPrice(minor, variant.gstRatePercent, display)}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : (
              <>
                <p className="mt-1 text-2xl font-semibold text-graphite-900">Price on request</p>
                <p className="mt-2 text-meta text-ink-600">
                  No price is listed for this product yet. Tell us the seats and term and a written quotation in dirhams follows. Prices exclude {UAE_CONTACT.vatPercent}% UAE VAT.
                </p>
              </>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href="#quote">Request a quote</ButtonLink>
              <ButtonLink
                href={`https://wa.me/${UAE_CONTACT.whatsappDigits}?text=${encodeURIComponent(`Hi TechZoid, I'd like a quote for ${product.name}`)}`}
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
          heading={`Request a quote for ${product.name}`}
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
