import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { StatusBadge } from "@/components/ui/badge";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/guards";
import { getCrmQuotationForUser } from "@/lib/queries/crm-quotations";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
import { portalLinkAvailable } from "@/lib/crm/portal-link";

export const metadata: Metadata = { title: "Quotation" };

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ portal?: string }> };

type Line = {
  desc?: string | null;
  subDesc?: string | null;
  brand?: string | null;
  sku?: string | null;
  qty?: number;
  unit?: string | null;
  rate?: number;
  disc?: number;
  gst?: number;
};

const asLines = (value: unknown): Line[] => (Array.isArray(value) ? (value as Line[]) : []);
const asTerms = (value: unknown): string[] => (Array.isArray(value) ? (value as string[]) : []);
/** Rates arrive in major units; money here is formatted from minor. */
const money = (major: number | undefined, currency: string) => formatMoney(Math.round((major ?? 0) * 100), currency);

export default async function AccountCrmQuotationPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { portal } = await searchParams;
  const user = await requireUser(`/account/quotes/crm/${id}`);

  // Scoped in the query: another organisation's id is the same 404 as no id.
  const quotation = await getCrmQuotationForUser(user, id);
  if (!quotation) notFound();

  const canRespond = quotation.status.toLowerCase() === "sent" && (await portalLinkAvailable());
  const lines = asLines(quotation.items);
  const terms = asTerms(quotation.terms);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/account/quotes" className="text-[15px] text-accent-700 hover:underline">
          &larr; All quotations
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono text-[1.35rem] text-graphite-900">{quotation.number}</h2>
          <StatusBadge status={quotation.status} />
        </div>
        {quotation.subject ? <p className="mt-1.5 text-[16px] text-ink-600">{quotation.subject}</p> : null}
        <p className="mt-1.5 text-[15px] text-ink-500">
          {quotation.issuedOn ? `Issued ${formatDate(quotation.issuedOn)}` : null}
          {quotation.validUntil ? ` · Valid until ${formatDate(quotation.validUntil)}` : null}
          {quotation.preparedBy ? ` · Prepared by ${quotation.preparedBy}` : null}
        </p>
      </div>

      {canRespond ? (
        <section className="rounded-(--radius-lg) border border-line bg-surface-muted p-5">
          <h3 className="text-[16.5px] font-semibold text-graphite-900">Accept or decline this quotation</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-600">
            Responses are recorded in our sales team&apos;s secure portal. You will be taken there with no
            further sign-in.
          </p>
          {portal === "unavailable" ? (
            <p role="alert" className="mt-2 text-[15px] text-ink-700">
              The secure portal could not be reached just now. Please try again in a minute, or reply to the
              email this quotation came with.
            </p>
          ) : null}
          <ButtonLink href={`/account/quotes/crm/${id}/portal`} size="sm" className="mt-4">
            Review and respond
          </ButtonLink>
        </section>
      ) : null}

      {quotation.intro ? (
        <p className="whitespace-pre-wrap text-[16px] leading-relaxed text-ink-700">{quotation.intro}</p>
      ) : null}

      <section>
        <h3 className="mb-4 text-[16.5px] font-semibold text-graphite-900">Items</h3>
        <TableWrap>
          <Table className="min-w-[40rem]">
            <thead>
              <tr>
                <Th>Description</Th>
                <Th>Qty</Th>
                <Th>Rate</Th>
                <Th>Disc.</Th>
                <Th>Tax</Th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <Tr key={index}>
                  <Td className="font-medium text-graphite-900">
                    {line.desc}
                    {line.subDesc ? <span className="mt-0.5 block text-[13.5px] font-normal text-ink-500">{line.subDesc}</span> : null}
                    {line.sku ? <span className="mt-0.5 block font-mono text-[12.5px] font-normal text-ink-500">{line.sku}</span> : null}
                  </Td>
                  <Td className="tabular-nums">
                    {line.qty ?? 0}
                    {line.unit ? ` ${line.unit}` : ""}
                  </Td>
                  <Td className="tabular-nums">{money(line.rate, quotation.currency)}</Td>
                  <Td className="tabular-nums">{line.disc ? `${line.disc}%` : "—"}</Td>
                  <Td className="tabular-nums">{line.gst ? `${line.gst}%` : "—"}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>

        <dl className="mt-4 ml-auto max-w-xs space-y-1.5 text-[16px]">
          <div className="flex justify-between gap-6 text-ink-600">
            <dt>Taxable value</dt>
            <dd className="tabular-nums">{formatMoney(quotation.taxableMinor, quotation.currency)}</dd>
          </div>
          <div className="flex justify-between gap-6 text-ink-600">
            <dt>Tax</dt>
            <dd className="tabular-nums">{formatMoney(quotation.taxMinor, quotation.currency)}</dd>
          </div>
          <div className="flex justify-between gap-6 border-t border-line pt-2 font-semibold text-graphite-900">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(quotation.totalMinor, quotation.currency)}</dd>
          </div>
        </dl>
      </section>

      {quotation.paymentTerms || quotation.deliveryTerms || terms.length > 0 ? (
        <section className="rounded-(--radius-lg) border border-line bg-white p-5">
          <h3 className="text-[16.5px] font-semibold text-graphite-900">Terms</h3>
          <ul className="mt-3 space-y-1.5 text-[15px] leading-relaxed text-ink-600">
            {quotation.paymentTerms ? <li>Payment: {quotation.paymentTerms}</li> : null}
            {quotation.deliveryTerms ? <li>Delivery: {quotation.deliveryTerms}</li> : null}
            {terms.map((term, index) => (
              <li key={index}>{term}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {quotation.footer ? <p className="whitespace-pre-wrap text-[15px] text-ink-500">{quotation.footer}</p> : null}
    </div>
  );
}
