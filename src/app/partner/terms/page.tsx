import type { Metadata } from "next";
import Link from "next/link";

import { TermsDocument } from "@/components/reseller/terms-document";
import { publishedTerms, renderedBody } from "@/lib/reseller/terms";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller terms and conditions", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The terms currently in force, readable without an account so an applicant can read them before they start. */
export default async function ResellerTermsPage() {
  const terms = await publishedTerms();
  return (
    <div className="container-page py-12">
      <article className="mx-auto max-w-3xl rounded-(--radius-lg) border border-line bg-white p-8 print:border-0 print:p-0">
        {terms ? (
          <>
            <header className="mb-6 border-b border-line pb-4">
              <h1 className="text-2xl font-bold text-graphite-900">{terms.title}</h1>
              <p className="mt-1 text-[15px] text-ink-500">Version {terms.version}{terms.publishedAt ? ` · in force from ${formatDate(terms.publishedAt)}` : ""}</p>
            </header>
            <TermsDocument body={await renderedBody(terms.body)} />
          </>
        ) : (
          <div>
            <h1 className="text-2xl font-bold text-graphite-900">Reseller terms and conditions</h1>
            <p className="mt-3 text-[16.5px] text-ink-600">The terms have not been published yet. Please contact TechZoid.</p>
            <p className="mt-4 text-[16px]"><Link href="/partner/apply" className="text-accent-700">Back to the application page</Link></p>
          </div>
        )}
      </article>
    </div>
  );
}
