import type { Metadata } from "next";

import { CmsPage } from "@/lib/cms-route";
import { getPage } from "@/lib/queries/pages";
import { isUae } from "@/lib/region-server";
import { UaePage } from "@/components/marketing/uae-page";
import { UAE_PAGES } from "@/lib/content/uae";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const copy = UAE_PAGES["autocad"];

function generateMetadataIndia(): Metadata {
  return buildMetadata({
    title: copy.title,
    absoluteTitle: true,
    description: copy.description,
    path: copy.path,
    // Held out of search until there are UAE (AED) prices to show; no hreflang points at it meanwhile.
    noIndex: "thin",
  });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  // On techzoid.ae the full page (plans, comparisons, answers, quote form) is shown, cleaned for the UAE; the short
  // authored page is the fallback, and what the Indian site's /ae address still shows.
  if ((await isUae()) && (await getPage("autocad"))) return <CmsPage slug="autocad" />;
  return <UaePage copy={copy} showOffice={false} />;
}
