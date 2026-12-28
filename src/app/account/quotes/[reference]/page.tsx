import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/badge";
import { AccountForm } from "@/components/account/account-form";
import { Field, Input, Textarea } from "@/components/ui/form";
import { askAboutQuote, decideQuote, requestQuoteRevision } from "@/app/account/actions";
import { requireUser } from "@/lib/auth/guards";
import { orgScope } from "@/lib/auth/scope";
import { quoteVersions } from "@/lib/quote-revision";
import { getSiteConfig } from "@/lib/site-config";
import { QuoteThread } from "@/components/quotes/quote-thread";
import { QuoteVersions } from "@/components/quotes/quote-versions";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { isQuoteExpired, priceLine } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { isUae } from "@/lib/region-server";

export const metadata: Metadata = { title: "Quotation" };

type PageProps = { params: Promise<{ reference: string }> };

export default async function AccountQuoteDetailPage({ params }: PageProps) {
  const { reference } = await params;
  const user = await requireUser(`/account/quotes/${reference}`);
  const uae = await isUae();

  /**
   * Scoped to the organisation, so another organisation's quotation returns
   * nothing and renders the same 404 as one that does not exist.
   *
   * A DRAFT quotation is excluded too: an unsent draft is internal working
   * material and must not be visible to the customer it concerns.
   */
  const quote = await prisma.quote.findFirst({
    where: { reference, ...orgScope(user), status: { not: "DRAFT" } },
    select: {
      reference: true,
      status: true,
      createdAt: true,
      sentAt: true,
      validUntil: true,
      notes: true,
      currency: true,
      subtotalMinor: true,
      discountMinor: true,
      taxMinor: true,
      totalMinor: true,
      id: true,
      rootId: true,
      version: true,
      revisionNote: true,
      supersededAt: true,
      enquiry: { select: { reference: true } },
      orders: { select: { reference: true, status: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          kind: true,
          body: true,
          fromStaff: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      },
      items: {
        orderBy: { productName: "asc" },
        select: {
          id: true,
          productName: true,
          sku: true,
          quantity: true,
          unitPriceMinor: true,
          discountMinor: true,
          gstRatePercent: true,
          lineTotalMinor: true,
        },
      },
    },
  });
  if (!quote) notFound();

  const expired = isQuoteExpired(quote.validUntil);
  const decidable = quote.status === "SENT" && !expired;
  const [versions, config] = await Promise.all([
    quoteVersions(quote.rootId ?? quote.id),
    getSiteConfig(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/account/quotes" className="text-[15px] text-accent-700 hover:underline">
          &larr; All quotations
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono text-[1.35rem] text-graphite-900">{quote.reference}</h2>
          <StatusBadge status={expired && quote.status === "SENT" ? "EXPIRED" : quote.status} />
        </div>
        <p className="mt-3">
          <a
            href={`/account/quotes/${quote.reference}/pdf`}
            className="inline-flex h-9 items-center rounded-(--radius-md) border border-line-strong px-3.5 text-[15px] font-medium text-graphite-900 hover:border-graphite-400"
          >
            Download PDF
          </a>
        </p>
        <p className="mt-2 text-[15px] text-ink-500">
          Issued {formatDate(quote.sentAt ?? quote.createdAt)}
          {quote.validUntil ? ` · valid until ${formatDate(quote.validUntil)}` : ""}
          {quote.enquiry ? ` · from enquiry ${quote.enquiry.reference}` : ""}
        </p>
      </div>

      {versions.length > 1 ? (
        <section>
          <h3 className="mb-4 text-[16.5px] font-semibold text-graphite-900">Versions</h3>
          <QuoteVersions
            versions={versions}
            current={quote.reference}
            basePath="/account/quotes"
          />
        </section>
      ) : null}

      {/*
        * The tax column and row appear where there is tax.
        *
        * A quotation written in dollars or dirhams carries no Indian GST — the
        * supply is an export — and "GST 0% · $0.00" beside every line asserts
        * that the tax applies and came to nothing. That is a different claim
        * from the document's, and a false one. The emailed quotation and the
        * PDF leave it out on the same rule; see `lib/quote-currency.ts`.
        */}
      <section>
        <h3 className="mb-4 text-[16.5px] font-semibold text-graphite-900">Quoted items</h3>
        <TableWrap>
          <Table className="min-w-[38rem]">
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Qty</Th>
                <Th>Unit price</Th>
                <Th>Line total</Th>
                {quote.taxMinor > 0 ? <Th>GST</Th> : null}
              </tr>
            </thead>
            <tbody>
              {quote.items.map((item) => {
                const line = priceLine(item);
                return (
                  <Tr key={item.id}>
                    <Td className="font-medium text-graphite-900">
                      {item.productName}
                      <span className="mt-0.5 block font-mono text-[12.5px] font-normal text-ink-500">
                        {item.sku}
                      </span>
                    </Td>
                    <Td className="tabular-nums">{item.quantity}</Td>
                    <Td className="tabular-nums">
                      {formatMoney(item.unitPriceMinor, quote.currency)}
                    </Td>
                    <Td className="tabular-nums font-medium text-graphite-900">
                      {formatMoney(item.lineTotalMinor, quote.currency)}
                    </Td>
                    {quote.taxMinor > 0 ? (
                      <Td className="tabular-nums text-[15px]">
                        {item.gstRatePercent}% · {formatMoney(line.taxMinor, quote.currency)}
                      </Td>
                    ) : null}
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </TableWrap>

        <dl className="mt-5 ml-auto max-w-xs space-y-2 text-[15px]">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-500">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(quote.subtotalMinor, quote.currency)}</dd>
          </div>
          {quote.discountMinor > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">Discount</dt>
              <dd className="tabular-nums text-success-700">
                − {formatMoney(quote.discountMinor, quote.currency)}
              </dd>
            </div>
          ) : null}
          {quote.taxMinor > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">GST</dt>
              <dd className="tabular-nums">{formatMoney(quote.taxMinor, quote.currency)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3 border-t border-line pt-2 text-[16.5px] font-semibold text-graphite-900">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(quote.totalMinor, quote.currency)}</dd>
          </div>
        </dl>
      </section>

      <section className="max-w-2xl">
        <h3 className="mb-4 text-[16.5px] font-semibold text-graphite-900">Questions on this quotation</h3>
        <QuoteThread messages={quote.messages} staffLabel={config.tradingName} />

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-(--radius-lg) border border-line bg-white p-5">
            <AccountForm
              action={askAboutQuote}
              submitLabel="Send question"
              pendingLabel="Sending…"
              variant="outline"
              hidden={{ reference: quote.reference }}
              compact
            >
              <Field label="Ask a question" name="body">
                <Textarea name="body" rows={3} maxLength={4000} />
              </Field>
            </AccountForm>
          </div>

          <div className="rounded-(--radius-lg) border border-line bg-white p-5">
            <AccountForm
              action={requestQuoteRevision}
              submitLabel="Request a revision"
              pendingLabel="Sending…"
              variant="outline"
              hidden={{ reference: quote.reference }}
              compact
            >
              <Field
                label="Ask for changes"
                name="body"
                hint="Say what should change. We will issue a revised version; this one stays as it is."
              >
                <Textarea name="body" rows={3} maxLength={4000} />
              </Field>
            </AccountForm>
          </div>
        </div>
      </section>

      {quote.notes ? (
        <section className="rounded-(--radius-lg) border border-line bg-surface-muted p-5">
          <h3 className="text-[16.5px] font-semibold text-graphite-900">Notes on this quotation</h3>
          <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-700">
            {quote.notes}
          </p>
        </section>
      ) : null}

      {uae ? (
        <section className="max-w-xl rounded-(--radius-lg) border border-line bg-surface-muted p-5">
          <h3 className="text-[16.5px] font-semibold text-graphite-900">Going ahead with this quotation</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-600">
            {expired
              ? "This quotation has expired. Ask us to re-price it and we will issue a fresh one."
              : "Send us a message above to confirm, to ask a question or to ask for changes. Our team replies here and by email."}
          </p>
        </section>
      ) : quote.orders.length > 0 ? (
        <section className="rounded-(--radius-lg) border border-success-600/30 bg-success-50 p-5">
          <h3 className="text-[16.5px] font-semibold text-success-700">Order raised</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-700">
            This quotation has been accepted and order{" "}
            <Link href="/account/orders" className="font-mono text-accent-700 underline underline-offset-2">
              {quote.orders[0]!.reference}
            </Link>{" "}
            was raised against it.
          </p>
        </section>
      ) : decidable ? (
        <section className="max-w-xl rounded-(--radius-lg) border border-line bg-white p-5">
          <h3 className="text-[16.5px] font-semibold text-graphite-900">Respond to this quotation</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-600">
            Accepting raises an order against these prices. No payment is taken here — we invoice
            against your purchase order and confirm provisioning separately.
          </p>

          <div className="mt-5 space-y-6">
            <AccountForm action={decideQuote} submitLabel="Accept quotation" pendingLabel="Accepting…">
              <input type="hidden" name="reference" value={quote.reference} />
              <input type="hidden" name="decision" value="ACCEPTED" />
              <Field
                label="Your purchase order number"
                name="poNumber"
                hint="Optional. Recorded on the order and printed on the invoice."
              >
                <Input name="poNumber" maxLength={64} />
              </Field>
            </AccountForm>

            <div className="border-t border-line pt-5">
              <p className="mb-3 text-[15px] text-ink-600">
                Not proceeding? Letting us know stops the follow-ups.
              </p>
              <AccountForm
                action={decideQuote}
                submitLabel="Decline quotation"
                pendingLabel="Recording…"
              >
                <input type="hidden" name="reference" value={quote.reference} />
                <input type="hidden" name="decision" value="DECLINED" />
              </AccountForm>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-(--radius-lg) border border-line bg-surface-muted p-5">
          <h3 className="text-[16.5px] font-semibold text-graphite-900">
            {expired ? "This quotation has expired" : "No action available"}
          </h3>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-600">
            {expired
              ? "Prices move, so quotations carry a validity period. Ask us to re-price it and we will issue a fresh quotation."
              : "This quotation has already been responded to."}
          </p>
          <Link
            href="/contact"
            className="mt-3 inline-block text-[15px] font-medium text-accent-700 underline underline-offset-2"
          >
            Request a new quotation
          </Link>
        </section>
      )}
    </div>
  );
}
