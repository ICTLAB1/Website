import { regionForRender } from "@/lib/region-server";
import { PhotoHeader } from "@/components/marketing/page-photo";
import { photoForPath } from "@/lib/page-photos";
import type { Metadata } from "next";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { CatalogueListing } from "@/components/catalogue/catalogue-listing";
import {
  cleanQuery,
  parseCatalogueParams,
  type RawSearchParams,
} from "@/lib/catalogue-params";
import { TENTATIVE_PRICE_NOTE, UAE_PRICE_NOTE } from "@/lib/catalogue/quote-only";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

type PageProps = { searchParams: Promise<RawSearchParams> };

async function generateMetadataIndia({
  searchParams,
}: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = cleanQuery(params.q);
  const hasFilters = Object.keys(params).some(
    (key) => key !== "page" && params[key],
  );

  /*
   * "Licensing from Every Major Brand" was the claim here, and it is not one
   * this page can support: it lists forty brands, which is not every major
   * brand, and there is no list anywhere that says which brands those would be.
   * The named brands below are the ones actually in the catalogue, so the
   * description makes the specific claim and the title stops making the
   * unbounded one. It is nine characters shorter as a side effect.
   */
  const title = query
    ? `Search results for “${query}”`
    : "Software Catalogue — Licensing and Renewals";

  return buildMetadata({
    title,
    description:
      "Enterprise software licensing from Microsoft, Adobe, Autodesk, Zoho, SketchUp, Corel, HPE and Dell. Filter by category, brand, licence type and price.",
    path: "/products",
    // Filtered permutations are near-duplicates of the base listing, so only the clean /products view is offered
    // for indexing. "thin" is `noindex, follow` (the canonical stays the clean /products): the product links on a
    // filtered view still count, and Google must be able to read this tag to drop the old filter addresses.
    noIndex: hasFilters ? "thin" : false,
  });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function ProductsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const filters = parseCatalogueParams(params);

  const photo = photoForPath("/products");

  return (
    <>
      <div className="container-page">
        <Breadcrumb
          items={[{ label: "Home", href: "/" }, { label: "Products" }]}
        />
      </div>
      {photo ? (
        <PhotoHeader photo={photo}>
          <h1 className="text-3xl text-white sm:text-4xl">
            {filters.q ? `Results for “${filters.q}”` : "Software catalogue"}
          </h1>
          <p className="mt-3 text-[16.5px] leading-relaxed text-graphite-100">
            Licensing across Microsoft, Adobe, Autodesk, Zoho, SketchUp, Corel
            and enterprise infrastructure.{" "}
            {/*
            The shared note rather than a sentence of its own. This header used
            to say prices exclude GST and are confirmed on a quotation, which is
            true and tells a reader nothing they can act on — and it was a third
            hand-written copy of a rule that now lives in one place.
          */}
            {regionForRender() === "AE" ? UAE_PRICE_NOTE : TENTATIVE_PRICE_NOTE}
          </p>
        </PhotoHeader>
      ) : null}
      <div className="container-page pb-16 pt-10">
        <CatalogueListing
          params={params}
          filters={filters}
          basePath="/products"
        />

        <div className="mt-14 rounded-(--radius-lg) border border-line bg-surface-muted p-6 sm:p-8">
          <h2 className="text-[1.25rem]">Cannot find what you need?</h2>
          <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-ink-600">
            {regionForRender() === "AE"
              ? "This catalogue lists our most-requested licensing. We source more than is listed here, including publisher products that are only ever quoted. Tell us the requirement and we will price it."
              : "This catalogue lists our most-requested licensing. We source considerably more than is listed here, including hardware configurations and publisher products that are only ever quoted. Tell us the requirement and we will price it."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/enquiry">Request enterprise pricing</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Talk to a specialist
            </ButtonLink>
            {regionForRender() === "AE" ? null : (
              <ButtonLink href="/hardware" variant="outline">
                Business laptops &amp; desktops
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
