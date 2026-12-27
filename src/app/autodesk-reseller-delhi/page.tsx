import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LocalPageView } from "@/components/marketing/local-page";
import { LOCAL_PAGES } from "@/lib/content/local-pages";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const SLUG = "autodesk-reseller-delhi";

function generateMetadataIndia(): Metadata {
  const page = LOCAL_PAGES[SLUG];
  if (!page) return {};
  return buildMetadata({ title: page.title, absoluteTitle: true, finalDescription: true, description: page.description, path: `/${SLUG}` });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  const page = LOCAL_PAGES[SLUG];
  if (!page) notFound();
  return <LocalPageView page={page} />;
}
