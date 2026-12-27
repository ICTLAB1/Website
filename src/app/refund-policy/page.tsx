import type { Metadata } from "next";
import { CmsPage, cmsMetadata } from "@/lib/cms-route";
import { regionalMetadata } from "@/lib/regional-metadata";

/** Content lives in the CMS under the "refund-policy" slug, so counsel's edits need no deploy. */
async function generateMetadataIndia(): Promise<Metadata> {
  return cmsMetadata("refund-policy", "/refund-policy");
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  return <CmsPage slug="refund-policy" />;
}
