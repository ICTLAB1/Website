import type { Metadata } from "next";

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
    return (
      <>
        <UaeHome />
        <UaePage copy={copy} showOffice={true} embedded />
      </>
    );
  }
  return <UaePage copy={copy} showOffice={true} />;
}
