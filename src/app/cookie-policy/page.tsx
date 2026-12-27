import type { Metadata } from "next";
import { CmsPage, cmsMetadata } from "@/lib/cms-route";
import { regionalMetadata } from "@/lib/regional-metadata";
import { UaeLegalPage } from "@/components/marketing/uae-legal-page";
import { UAE_LEGAL } from "@/lib/content/uae-legal";
import { hreflangFor } from "@/lib/hreflang";
import { isUae } from "@/lib/region-server";
import { buildMetadata } from "@/lib/seo";

/** Content lives in the CMS under the "cookie-policy" slug, so counsel's edits need no deploy. */
async function generateMetadataIndia(): Promise<Metadata> {
  return cmsMetadata("cookie-policy", "/cookie-policy");
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  // The UAE site has its own text for this page; the Indian one is not shown there.
  if (await isUae()) {
    const doc = UAE_LEGAL.cookies;
    return regionalMetadata(
      buildMetadata({ title: doc.title, absoluteTitle: true, description: doc.description, path: doc.path, languages: hreflangFor(doc.path) }),
    );
  }
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  if (await isUae()) return <UaeLegalPage doc={UAE_LEGAL.cookies} manageCookies />;
  return <CmsPage slug="cookie-policy" />;
}
