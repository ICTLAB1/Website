import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryGuidePage } from "@/components/marketing/category-guide";
import { CATEGORY_GUIDES } from "@/lib/content/guides";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const SLUG = "video-editing-software";

function generateMetadataIndia(): Metadata {
  const guide = CATEGORY_GUIDES[SLUG];
  if (!guide) return {};
  return buildMetadata({ title: guide.title, absoluteTitle: true, finalDescription: true, description: guide.description, path: `/${SLUG}` });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  const guide = CATEGORY_GUIDES[SLUG];
  if (!guide) notFound();
  return <CategoryGuidePage guide={guide} />;
}
