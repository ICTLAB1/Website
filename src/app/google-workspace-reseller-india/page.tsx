import type { Metadata } from "next";

import { ResellerIndiaPageView } from "@/components/marketing/reseller-india-page";
import { RESELLER_INDIA } from "@/lib/content/reseller-india";
import { buildMetadata } from "@/lib/seo";

const PAGE = RESELLER_INDIA["google-workspace-reseller-india"]!;

export function generateMetadata(): Metadata {
  return buildMetadata({ title: PAGE.title, absoluteTitle: true, finalDescription: true, description: PAGE.description, path: `/${PAGE.slug}` });
}

export default function Page() {
  return <ResellerIndiaPageView page={PAGE} />;
}
