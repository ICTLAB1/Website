import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ComparisonPage } from "@/components/marketing/comparison-page";
import { COMPARISONS } from "@/lib/content/comparisons";
import { isUae } from "@/lib/region-server";
import { regionalMetadata } from "@/lib/regional-metadata";
import { buildMetadata } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(COMPARISONS).map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = COMPARISONS[slug];
  if (!page) return {};
  return regionalMetadata(
    buildMetadata({
      title: page.title,
      description: page.description,
      path: `/compare/${slug}`,
    }),
  );
}

/** Plan comparison tables, built from the catalogue. India site only. */
export default async function Page({ params }: Params) {
  const { slug } = await params;
  const page = COMPARISONS[slug];
  if (!page || (await isUae())) notFound();
  return <ComparisonPage page={page} />;
}
