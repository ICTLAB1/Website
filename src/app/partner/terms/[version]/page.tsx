import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TermsDocument } from "@/components/reseller/terms-document";
import { prisma } from "@/lib/db";
import { renderedBody } from "@/lib/reseller/terms";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller terms and conditions", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** A specific version, so the exact text a reseller accepted can always be read again. Drafts are never shown here. */
export default async function ResellerTermsVersion({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  const terms = await prisma.resellerTerms.findFirst({ where: { version: decodeURIComponent(version), status: { in: ["PUBLISHED", "RETIRED"] } } });
  if (!terms) notFound();
  return (
    <div className="container-page py-12">
      <article className="mx-auto max-w-3xl rounded-(--radius-lg) border border-line bg-white p-8 print:border-0 print:p-0">
        <header className="mb-6 border-b border-line pb-4">
          <h1 className="text-2xl font-bold text-graphite-900">{terms.title}</h1>
          <p className="mt-1 text-[13px] text-ink-500">Version {terms.version}{terms.publishedAt ? ` · published ${formatDate(terms.publishedAt)}` : ""}{terms.status === "RETIRED" ? " · superseded by a later version" : ""}</p>
        </header>
        <TermsDocument body={await renderedBody(terms.body)} />
      </article>
    </div>
  );
}
