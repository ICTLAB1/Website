import Link from "next/link";

import { StatusBadge } from "@/components/ui/badge";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export type CrmQuotationRow = {
  id: string;
  number: string;
  status: string;
  issuedOn: string | null;
  validUntil: string | null;
  subject: string | null;
  currency: string;
  totalMinor: number;
  withdrawnAt?: Date | null;
};

/**
 * Quotations prepared in the sales team's own system, listed the same way as the
 * ones raised on this site. `href` is given for a customer (who may open one) and
 * omitted for staff, whose screen is not where these are edited.
 */
export function CrmQuotationsTable({
  quotations,
  href,
}: {
  quotations: CrmQuotationRow[];
  href?: (id: string) => string;
}) {
  return (
    <TableWrap>
      <Table>
        <thead>
          <tr>
            <Th>Number</Th>
            <Th>Issued</Th>
            <Th>Valid until</Th>
            <Th>Total (incl. tax)</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {quotations.map((quote) => (
            <Tr key={quote.id}>
              <Td>
                {href ? (
                  <Link href={href(quote.id)} className="font-mono text-[15px] font-medium text-accent-700 hover:underline">
                    {quote.number}
                  </Link>
                ) : (
                  <span className="font-mono text-[15px]">{quote.number}</span>
                )}
                {quote.subject ? <span className="mt-0.5 block text-[13.5px] text-ink-500">{quote.subject}</span> : null}
              </Td>
              <Td>{quote.issuedOn ? formatDate(quote.issuedOn) : "—"}</Td>
              <Td>{quote.validUntil ? formatDate(quote.validUntil) : "—"}</Td>
              <Td className="tabular-nums font-medium text-graphite-900">{formatMoney(quote.totalMinor, quote.currency)}</Td>
              <Td>
                <StatusBadge status={quote.withdrawnAt ? "Withdrawn" : quote.status} />
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </TableWrap>
  );
}
