import type { Metadata } from "next";

import { UaePage } from "@/components/marketing/uae-page";
import { UAE_PAGES } from "@/lib/content/uae";
import { buildMetadata } from "@/lib/seo";

const copy = UAE_PAGES["adobe-creative-cloud"];

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: copy.title,
    absoluteTitle: true,
    description: copy.description,
    path: copy.path,
    // Held out of search until there are UAE (AED) prices to show; no hreflang points at it meanwhile.
    noIndex: "thin",
  });
}

export default function Page() {
  return <UaePage copy={copy} showOffice={false} />;
}
