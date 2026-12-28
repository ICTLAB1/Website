import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { UaeLegalPage } from "@/components/marketing/uae-legal-page";
import { UAE_LEGAL } from "@/lib/content/uae-legal";
import { hreflangFor } from "@/lib/hreflang";
import { regionalMetadata } from "@/lib/regional-metadata";
import { isUae } from "@/lib/region-server";
import { buildMetadata } from "@/lib/seo";

const doc = UAE_LEGAL.accessibility;

/** A page of the UAE site only: the Indian site has no such page and answers 404. */
export async function generateMetadata(): Promise<Metadata> {
  if (!(await isUae())) return buildMetadata({ title: "Page not found", description: "This page is not available.", path: doc.path, noIndex: true });
  return regionalMetadata(buildMetadata({ title: doc.title, absoluteTitle: true, description: doc.description, path: doc.path, languages: hreflangFor(doc.path) }));
}

export default async function Page() {
  if (!(await isUae())) notFound();
  return <UaeLegalPage doc={doc} />;
}
