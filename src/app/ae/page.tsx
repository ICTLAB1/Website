import type { Metadata } from "next";

import { BlockRenderer } from "@/components/blocks";
import { getPage } from "@/lib/queries/pages";
import { resolveBlocks } from "@/lib/blocks/resolve";
import { UaeHome } from "@/components/marketing/uae-home";
import { isUae } from "@/lib/region-server";
import { UaePage } from "@/components/marketing/uae-page";
import { UAE_PAGES } from "@/lib/content/uae";
import { hreflangFor } from "@/lib/hreflang";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const copy = UAE_PAGES["home"];

function generateMetadataIndia(): Metadata {
  return buildMetadata({
    title: copy.title,
    absoluteTitle: true,
    description: copy.description,
    path: copy.path,
    languages: hreflangFor(copy.path),
  });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  // On techzoid.ae this is the home page, with the new design above the authored UAE copy. On the Indian
  // site it is the same /ae page as ever.
  if (await isUae()) {
    // The shelves, industries, certifications, brands and resources the Indian home page carries, read from
    // the same page and cleaned for the UAE (India wording and links to India-only pages are removed).
    const cms = await getPage("");
    const wanted: Array<[number, string]> = [
      [3, "COLLECTION_GRID"],
      [4, "PRODUCT_GRID"],
      [5, "PRODUCT_GRID"],
      [14, "INDUSTRY_GRID"],
      [15, "COLLECTION_GRID"],
      [19, "COLLECTION_GRID"],
      [21, "COLLECTION_GRID"],
    ];
    const blocks = cms ? wanted.flatMap(([index, type]) => (cms.blocks[index]?.type === type ? [cms.blocks[index]!] : [])) : [];
    const resolved = blocks.length > 0 ? await resolveBlocks(blocks, { brandSlug: null, faqTopic: null }) : null;
    return (
      <>
        <UaeHome />
        {resolved ? <BlockRenderer blocks={blocks} resolved={resolved} /> : null}
        <UaePage copy={copy} showOffice={true} embedded />
      </>
    );
  }
  return <UaePage copy={copy} showOffice={true} />;
}
