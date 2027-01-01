import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PriceInIndiaPage } from "@/components/marketing/price-in-india-page";
import { PRICE_PAGES } from "@/lib/content/price-pages";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const SLUG = "microsoft-365-business-basic-price-in-india";

export async function generateMetadata(): Promise<Metadata> {
  const page = PRICE_PAGES[SLUG];
  if (!page) return {};
  return regionalMetadata(buildMetadata({ title: page.title, absoluteTitle: true, description: page.description, path: `/${SLUG}` }));
}

export default async function Page() {
  const page = PRICE_PAGES[SLUG];
  if (!page) notFound();
  return <PriceInIndiaPage page={page} />;
}
