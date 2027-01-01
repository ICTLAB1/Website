import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";
import { isUae } from "@/lib/region-server";
import { publishedCaseStudies } from "@/lib/queries/trust";
import { CaseStudyList } from "@/components/trust/case-study-list";

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(
    buildMetadata({
      title: "Customer case studies",
      description:
        "How organisations in India bought and rolled out licensed software with TechZoid: the problem, what we supplied and the result.",
      path: "/case-studies",
    }),
  );
}

/** Hidden, as a 404, until at least one case study is published in the admin panel. India site only. */
export default async function CaseStudiesPage() {
  if (await isUae()) notFound();
  const studies = await publishedCaseStudies();
  if (studies.length === 0) notFound();

  return (
    <div className="container-page py-12">
      <h1 className="text-[2rem] font-bold text-graphite-900">
        Customer case studies
      </h1>
      <p className="mt-2 max-w-2xl text-[16.5px] text-ink-600">
        What customers needed, what we supplied and what came of it.
      </p>
      <div className="mt-8">
        <CaseStudyList studies={studies} />
      </div>
    </div>
  );
}
