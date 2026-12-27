import type { Metadata } from "next";
import { CmsPage, cmsMetadata } from "@/lib/cms-route";
import { regionalMetadata } from "@/lib/regional-metadata";

/** Content lives in the CMS under the "about" slug. */
async function generateMetadataIndia(): Promise<Metadata> {
  return cmsMetadata("about", "/about");
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  return <CmsPage slug="about" />;
}
