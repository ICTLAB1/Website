import Link from "next/link";
import type { Metadata } from "next";

import { StatusBadge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { quoteTotals, UAE_QUOTE_LABELS, UAE_QUOTE_STATUSES } from "@/lib/admin/uae-quote";
import { requireUaeStaff } from "@/lib/auth/guards";
import { formatMoney } from "@/lib/money";
import { listUaeQuotes } from "@/lib/queries/uae-admin";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Quotations" };

type PageProps = { searchParams: Promise<{ status?: string; q?: string; page?: string }> };

export default async function UaeQuotesPage({ searchParams }: PageProps) {
  await requireUaeStaff();
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const { items, total, totalPages } = await listUaeQuotes({ status: params.status, q: params.q, page: Number.isFinite(page) && page > 0 ? page : 1 });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl">Quotations</h1>
        <p className="mt-1.5 text-[14px] text-ink-600">
          {total} {total === 1 ? "quotation" : "quotations"} in dirhams. Start one from an enquiry.
        </p>
      </header>

      <form method="get" role="search" className="flex max-w-md gap-2">
        <label htmlFor="quote-search" className="sr-only">
          Search quotations
        </label>
        <input
          id="quote-search"
          type="search"
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Reference, company, name or email"
          className="h-11 flex-1 rounded-(--radius-md) border border-line-strong bg-white px-3 text-sm"
        />
        {params.status ? <input type="hidden" name="status" value={params.status} /> : null}
        <button type="submit" className="h-11 rounded-(--radius-md) bg-graphite-900 px-4 text-sm font-medium text-white hover:bg-graphite-800">
          Search
        </button>
      </form>

      <div className="scroll-x">
        <div className="flex min-w-max gap-1">
          <Link href="/admin/quotes" className={cn("rounded-(--radius-md) px-3 py-2 text-[13px]", !params.status ? "bg-graphite-900 font-medium text-white" : "text-ink-600 hover:bg-white")}>
            All
          </Link>
          {UAE_QUOTE_STATUSES.map((status) => (
            <Link
              key={status}
              href={`/admin/quotes?status=${status}`}
              className={cn("rounded-(--radius-md) px-3 py-2 text-[13px]", params.status === status ? "bg-graphite-900 font-medium text-white" : "text-ink-600 hover:bg-white")}
            >
              {UAE_QUOTE_LABELS[status]}
            </Link>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No quotations" description="Open an enquiry and choose “Draft quotation” to make the first one." />
      ) : (
        <>
          <TableWrap>
            <Table className="min-w-[44rem]">
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Company</Th>
                  <Th>Contact</Th>
                  <Th>Total (incl. VAT)</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((quote) => (
                  <Tr key={quote.id}>
                    <Td>
                      <Link href={`/admin/quotes/${quote.reference}`} className="font-mono text-[12px] font-medium text-accent-700 hover:underline">
                        {quote.reference}
                      </Link>
                      <span className="mt-0.5 block text-[11px] text-ink-500">{formatDate(quote.createdAt)}</span>
                    </Td>
                    <Td className="font-medium text-graphite-900">{quote.companyName}</Td>
                    <Td className="text-[13px]">
                      {quote.customerName}
                      <span className="mt-0.5 block text-[12px] text-ink-500">{quote.customerEmail}</span>
                    </Td>
                    <Td className="tabular-nums">{formatMoney(quoteTotals(quote.items).total, "AED")}</Td>
                    <Td>
                      <StatusBadge status={quote.status} />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
          <Pagination
            page={page > 0 ? page : 1}
            totalPages={totalPages}
            buildHref={(target) => {
              const query = new URLSearchParams();
              if (params.status) query.set("status", params.status);
              if (params.q) query.set("q", params.q);
              if (target > 1) query.set("page", String(target));
              const search = query.toString();
              return search ? `/admin/quotes?${search}` : "/admin/quotes";
            }}
          />
        </>
      )}
    </div>
  );
}
