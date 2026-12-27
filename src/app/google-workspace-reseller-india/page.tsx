import type { Metadata } from "next";

import { ResellerIndiaPageView } from "@/components/marketing/reseller-india-page";
import { RESELLER_INDIA } from "@/lib/content/reseller-india";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const PAGE = RESELLER_INDIA["google-workspace-reseller-india"]!;

function generateMetadataIndia(): Metadata {
  return buildMetadata({ title: PAGE.title, absoluteTitle: true, finalDescription: true, description: PAGE.description, path: `/${PAGE.slug}` });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default function Page() {
  return <ResellerIndiaPageView page={PAGE} />;
}
