import Link from "next/link";
import type { Metadata } from "next";

import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { listUserQuotes } from "@/lib/queries/account";
import { listCrmQuotationsForUser } from "@/lib/queries/crm-quotations";
import { CrmQuotationsTable } from "@/components/quotes/crm-quotations-table";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { isUae } from "@/lib/region-server";

export const metadata: Metadata = { title: "Quotations" };

export default async function AccountQuotesPage() {
  const user = await requireUser("/account/quotes");
  const uae = await isUae();
  const [quotes, crmQuotations] = await Promise.all([listUserQuotes(user), listCrmQuotationsForUser(user)]);

  if (quotes.length === 0 && crmQuotations.length === 0) {
    return (
      <EmptyState
        title="No quotations yet"
        description="Quotations prepared against your enquiries appear here with their totals and validity dates."
        action={<ButtonLink href="/enquiry">Request a quotation</ButtonLink>}
      />
    );
  }

  return (
    <section>
      {crmQuotations.length > 0 ? (
        <div className="mb-10">
          <h2 className="mb-2 text-[1.15rem]">Quotations from your account manager</h2>
          <p className="mb-5 text-[16px] text-ink-600">
            Prepared and sent by our sales team. They appear here as soon as they are sent.
          </p>
          <CrmQuotationsTable quotations={crmQuotations} href={(id) => `/account/quotes/crm/${id}`} />
        </div>
      ) : null}
      {quotes.length > 0 ? (
        <>
      <h2 className="mb-2 text-[1.15rem]">Quotations</h2>
      <p className="mb-5 text-[16px] text-ink-600">
        {uae ? "Open a quotation to review its lines, ask a question or ask for changes." : "Open a quotation to review its lines and accept or decline it."}
      </p>
      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th>Reference</Th>
              <Th>Issued</Th>
              <Th>Valid until</Th>
              <Th>Lines</Th>
              <Th>{uae ? "Total" : "Total (incl. GST)"}</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((quote) => (
              <Tr key={quote.reference}>
                <Td>
                  <Link
                    href={`/account/quotes/${quote.reference}`}
                    className="font-mono text-[15px] font-medium text-accent-700 hover:underline"
                  >
                    {quote.reference}
                  </Link>
                </Td>
                <Td>{formatDate(quote.createdAt)}</Td>
                <Td>{formatDate(quote.validUntil)}</Td>
                <Td className="tabular-nums">{quote._count.items}</Td>
                <Td className="tabular-nums font-medium text-graphite-900">
                  {formatMoney(quote.totalMinor, quote.currency)}
                </Td>
                <Td>
                  <StatusBadge status={quote.status} />
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </TableWrap>
        </>
      ) : null}
    </section>
  );
}
