import Link from "next/link";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/form";
import { createTermsDraft, publishTermsVersion, saveTermsDraft } from "@/app/admin/reseller-actions";
import { can } from "@/lib/auth/capabilities";
import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { placeholdersIn } from "@/lib/reseller/terms-text";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller terms" };

export default async function AdminResellerTerms() {
  const staff = await requireCapability("resellers.read");
  const versions = await prisma.resellerTerms.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { acceptances: true } } } });
  const mayEdit = can(staff, "resellers.approve");
  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <p className="text-meta"><Link href="/admin/resellers" className="text-accent-700">Resellers</Link></p>
        <h1 className="mt-1 text-2xl">Reseller terms and conditions</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-600">Applicants must accept the published version before they can submit. A published version is never edited: what an applicant accepted has to stay exactly what they saw, so a change is a new version. Only one version is published at a time. A draft cannot be published while it still contains a <code>[[placeholder]]</code>. Those mark what your lawyer or the business has to decide.</p>
        <p className="mt-2 text-[13px] text-ink-500">The seeded draft is a starting point written for review. It has not been checked by counsel. Do not publish it until it has been.</p>
      </header>

      {mayEdit ? (
        <section className="max-w-xl rounded-(--radius-lg) border border-dashed border-line-strong p-4">
          <AdminForm action={createTermsDraft} submitLabel="Start a new version" pendingLabel="Creating…" compact>
            <Field label="Version name" name="version" required hint="For example 2027-01. A copy of the latest text is the starting point."><Input name="version" required maxLength={40} /></Field>
          </AdminForm>
        </section>
      ) : null}

      <ul className="space-y-6">
        {versions.map((v) => {
          const left = placeholdersIn(v.body);
          return (
            <li key={v.id} className="rounded-(--radius-lg) border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3"><h2 className="text-[17px] font-semibold text-graphite-900">{v.version}</h2><Badge tone={v.status === "PUBLISHED" ? "success" : v.status === "DRAFT" ? "warning" : "neutral"}>{v.status}</Badge></div>
                <p className="text-[13px] text-ink-500">{v.publishedAt ? `Published ${formatDate(v.publishedAt)} · ` : ""}{v._count.acceptances} acceptance{v._count.acceptances === 1 ? "" : "s"}</p>
              </div>
              {v.status === "DRAFT" ? (
                <div className="mt-4 space-y-4">
                  {left.length > 0 ? (
                    <div role="status" className="rounded-(--radius-md) bg-warning-50 px-4 py-3 text-[14px] text-warning-800"><p className="font-semibold">{left.length} placeholder{left.length === 1 ? "" : "s"} still to fill in</p><ul className="mt-1 list-disc pl-5">{left.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                  ) : <p className="rounded-(--radius-md) bg-success-50 px-4 py-3 text-[14px] text-success-700">No placeholders left. It can be published.</p>}
                  {mayEdit ? (
                    <AdminForm action={saveTermsDraft} submitLabel="Save draft" pendingLabel="Saving…" variant="outline" compact hidden={{ id: v.id }}>
                      <Field label="Title" name="title" required><Input name="title" defaultValue={v.title} maxLength={160} /></Field>
                      <Field label="Text" name="body" required hint="Use ## for headings, a blank line between paragraphs, and - for list items. {{company}} and {{address}} are filled in from your settings."><Textarea name="body" rows={24} defaultValue={v.body} className="font-mono text-[13px]" /></Field>
                    </AdminForm>
                  ) : null}
                  {mayEdit ? <AdminForm action={publishTermsVersion} submitLabel="Publish this version" pendingLabel="Publishing…" compact hidden={{ id: v.id }} /> : null}
                </div>
              ) : (
                <p className="mt-3 text-[14px]"><Link href={`/partner/terms/${encodeURIComponent(v.version)}`} className="text-accent-700">Read this version</Link></p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
