import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { DocumentList } from "@/components/documents/document-list";
import { RequirementSummary } from "@/components/enquiry/requirement-summary";
import { StatusBadge } from "@/components/ui/badge";
import { Field, Select, Textarea } from "@/components/ui/form";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { updateUaeEnquiry } from "@/app/uae-admin/actions";
import { draftUaeQuote } from "@/app/uae-admin/quote-actions";
import { quoteTotals } from "@/lib/admin/uae-quote";
import { formatMoney } from "@/lib/money";
import { requireUaeStaff } from "@/lib/auth/guards";
import { getUaeEnquiry, listUaeQuotesForEnquiry } from "@/lib/queries/uae-admin";
import { allowedTransitions, RFQ_STATUS_HINTS, RFQ_STATUS_LABELS } from "@/lib/rfq";
import { formatDateTime, humanise } from "@/lib/utils";

export const metadata: Metadata = { title: "Enquiry" };

type PageProps = { params: Promise<{ reference: string }> };

export default async function UaeEnquiryPage({ params }: PageProps) {
  await requireUaeStaff();
  const { reference } = await params;
  const enquiry = await getUaeEnquiry(reference);
  if (!enquiry) notFound();
  const quotes = await listUaeQuotesForEnquiry(enquiry.id);

  return (
    <div className="space-y-8">
      <header>
        <Link href="/admin/enquiries" className="text-[13px] text-accent-700 hover:underline">
          &larr; Enquiries
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-mono text-2xl">{enquiry.reference}</h1>
          <StatusBadge status={enquiry.status} />
        </div>
        <p className="mt-1.5 text-[13px] text-ink-500">Received {formatDateTime(enquiry.createdAt)}</p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          {enquiry.documents.length > 0 ? (
            <section>
              <h2 className="mb-4 text-[1.05rem]">Attached</h2>
              <DocumentList documents={enquiry.documents} />
            </section>
          ) : null}

          {enquiry.requirement ? (
            <section>
              <h2 className="mb-4 text-[1.05rem]">{enquiry.kind === "BOQ" ? "Uploaded requirement" : "What they need"}</h2>
              <RequirementSummary value={enquiry.requirement} />
            </section>
          ) : null}

          {enquiry.items.length > 0 ? (
            <section>
              <h2 className="mb-4 text-[1.05rem]">Requested products</h2>
              <TableWrap>
                <Table className="min-w-[32rem]">
                  <thead>
                    <tr>
                      <Th>Product</Th>
                      <Th>SKU</Th>
                      <Th>Qty</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiry.items.map((item) => (
                      <Tr key={item.id}>
                        <Td className="font-medium text-graphite-900">
                          {item.productName}
                          {item.note ? <span className="mt-1 block text-[12px] font-normal text-ink-500">Note: {item.note}</span> : null}
                        </Td>
                        <Td className="font-mono text-[12px]">{item.sku}</Td>
                        <Td className="tabular-nums">{item.quantity}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </section>
          ) : null}

          <section>
            <h2 className="mb-4 text-[1.05rem]">Requirements</h2>
            <div className="rounded-(--radius-lg) border border-line bg-white p-5">
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink-700">
                {enquiry.requirements || "No additional requirements were provided."}
              </p>
            </div>
          </section>

          <section className="rounded-(--radius-lg) border border-accent-600/40 bg-accent-50 p-5">
            <h2 className="text-[15px] font-semibold text-graphite-900">Quotation</h2>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-ink-700">
              Starts a quotation in dirhams from the products above, priced from the UAE price table. You can change quantities, prices and discounts before marking it sent.
            </p>
            <div className="mt-4">
              <AdminForm action={draftUaeQuote} submitLabel="Draft quotation" pendingLabel="Drafting…" hidden={{ reference: enquiry.reference }} compact />
            </div>
            {quotes.length > 0 ? (
              <ul className="mt-4 divide-y divide-line border-t border-line text-[13px]">
                {quotes.map((quote) => (
                  <li key={quote.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <Link href={`/admin/quotes/${quote.reference}`} className="font-mono text-accent-700 hover:underline">
                      {quote.reference}
                    </Link>
                    <span className="tabular-nums">{formatMoney(quoteTotals(quote.items).total, "AED")}</span>
                    <StatusBadge status={quote.status} />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-(--radius-lg) border border-line bg-white p-5">
            <h2 className="text-[15px] font-semibold text-graphite-900">Contact</h2>
            <dl className="mt-4 space-y-2.5 text-[13px]">
              {[
                ["Company", enquiry.companyName],
                ["Contact", enquiry.contactName],
                ["Email", enquiry.contactEmail],
                ["Phone", enquiry.contactPhone],
                ["Location", [enquiry.city, enquiry.country].filter(Boolean).join(", ")],
                ["Users", enquiry.userCount ? String(enquiry.userCount) : "—"],
                ["Timeline", humanise(enquiry.timeline)],
                ["Account", enquiry.user ? enquiry.user.email : "Not signed in"],
              ].map(([label, value]) => (
                <div key={label} className="flex gap-3">
                  <dt className="w-20 shrink-0 text-ink-500">{label}</dt>
                  <dd className="min-w-0 break-words text-ink-700">{value || "—"}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-line pt-4">
              <a
                href={`mailto:${enquiry.contactEmail}?subject=${encodeURIComponent(`Your enquiry ${enquiry.reference}`)}`}
                className="inline-flex h-9 items-center rounded-(--radius-md) border border-line-strong px-3 text-[13px] font-medium text-graphite-900 hover:bg-graphite-50"
              >
                Reply by email
              </a>
            </div>
          </section>

          <section className="rounded-(--radius-lg) border border-line bg-white p-5">
            <h2 className="mb-4 text-[15px] font-semibold text-graphite-900">Update</h2>
            <AdminForm action={updateUaeEnquiry} submitLabel="Save" pendingLabel="Saving…" hidden={{ reference: enquiry.reference }}>
              <Field name="status" label="Status" required hint={RFQ_STATUS_HINTS[enquiry.status]}>
                <Select name="status" defaultValue={enquiry.status}>
                  <option value={enquiry.status}>{RFQ_STATUS_LABELS[enquiry.status]} (no change)</option>
                  {allowedTransitions(enquiry.status).map((status) => (
                    <option key={status} value={status}>
                      {RFQ_STATUS_LABELS[status]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field name="internalNotes" label="Internal notes" hint="Visible to staff only. Never shown to the customer.">
                <Textarea name="internalNotes" rows={6} maxLength={6000} defaultValue={enquiry.internalNotes ?? ""} />
              </Field>
            </AdminForm>
          </section>
        </aside>
      </div>
    </div>
  );
}
