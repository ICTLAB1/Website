import { notFound } from "next/navigation";

import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { placeOfSupply } from "@/lib/gstin";
import { formatMoney } from "@/lib/money";
import { invoiceTax } from "@/lib/reseller/invoice-math";
import { getSiteConfig } from "@/lib/site-config";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Tax invoice" };

/** Printable tax invoice (use the browser's Print, then Save as PDF). Figures come from the stored invoice, never recomputed from today's prices. */
export default async function PartnerInvoice({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireUser("/partner/invoices");
  const { number } = await params;
  const invoice = await prisma.resellerInvoice.findFirst({
    where: { number: decodeURIComponent(number), reseller: { companyId: user.companyId ?? "none" } },
    include: { order: { include: { lines: true, customer: true } }, reseller: { include: { company: true } } },
  });
  if (!invoice) notFound();
  const config = await getSiteConfig();
  const tax = invoiceTax(invoice.order.lines, invoice.supplierGstin, invoice.buyerGstin);
  const company = invoice.reseller.company;

  return (
    <article className="mx-auto max-w-3xl rounded-(--radius-lg) border border-line bg-white p-8 text-[14px] print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="text-xl font-bold text-graphite-900">Tax invoice</h2>
          <p className="mt-1 tabular-nums">{invoice.number}</p>
          <p className="text-ink-600">Date {formatDate(invoice.issuedAt)} · Order {invoice.order.reference}</p>
        </div>
        <div className="text-right text-ink-700">
          <p className="font-semibold">{config.entityName}</p>
          {config.address?.line1 ? <p>{[config.address.line1, config.address.line2, config.address.city, config.address.state, config.address.postcode].filter(Boolean).join(", ")}</p> : null}
          {invoice.supplierGstin ? <p>GSTIN {invoice.supplierGstin}</p> : null}
        </div>
      </header>
      <section className="grid gap-4 border-b border-line py-5 sm:grid-cols-2">
        <div>
          <p className="text-[12px] uppercase tracking-wide text-ink-500">Billed to</p>
          <p className="font-semibold">{company.name}</p>
          {[company.addressLine1, company.city, company.state, company.postcode].filter(Boolean).length ? <p>{[company.addressLine1, company.city, company.state, company.postcode].filter(Boolean).join(", ")}</p> : null}
          {invoice.buyerGstin ? <p>GSTIN {invoice.buyerGstin}</p> : <p className="text-ink-500">No GSTIN recorded</p>}
        </div>
        <div>
          <p className="text-[12px] uppercase tracking-wide text-ink-500">Subscriptions are for</p>
          <p className="font-semibold">{invoice.order.customer.name}</p>
          <p className="font-mono text-[13px]">{invoice.order.customer.tenantDomain}</p>
          {placeOfSupply(invoice.buyerGstin) ? <p className="text-ink-600">Place of supply: {placeOfSupply(invoice.buyerGstin)}</p> : null}
        </div>
      </section>
      <table className="mt-4 w-full text-left">
        <thead className="text-[12px] uppercase tracking-wide text-ink-500"><tr><th className="py-2">Description</th><th className="py-2 text-right">Seats</th><th className="py-2 text-right">Rate</th><th className="py-2 text-right">Amount</th></tr></thead>
        <tbody className="divide-y divide-line">
          {invoice.order.lines.map((l) => (
            <tr key={l.id}><td className="py-2"><p>{l.productName}, {l.variantName}</p><p className="text-[12px] text-ink-500">{l.sku}{l.subscriptionRef ? ` · subscription ${l.subscriptionRef}` : ""} · SAC 997331 · GST {l.gstRatePercent}%</p></td><td className="py-2 text-right tabular-nums">{l.seats}</td><td className="py-2 text-right tabular-nums">{formatMoney(l.unitMinor)}</td><td className="py-2 text-right tabular-nums">{formatMoney(l.lineMinor)}</td></tr>
          ))}
        </tbody>
        <tfoot className="tabular-nums">
          <tr className="border-t border-line"><td colSpan={3} className="py-1.5 text-right text-ink-600">Taxable value</td><td className="py-1.5 text-right">{formatMoney(invoice.subtotalMinor)}</td></tr>
          {tax.heads.map((h) => <tr key={h.label + h.ratePercent}><td colSpan={3} className="py-1.5 text-right text-ink-600">{h.label} @ {h.ratePercent}%</td><td className="py-1.5 text-right">{formatMoney(h.amountMinor)}</td></tr>)}
          <tr className="border-t border-line font-semibold"><td colSpan={3} className="py-2 text-right">Total</td><td className="py-2 text-right">{formatMoney(invoice.totalMinor)}</td></tr>
        </tfoot>
      </table>
      <p className="mt-6 text-[12px] text-ink-500">This is a computer-generated invoice. Subscriptions are supplied under Microsoft&rsquo;s Customer Agreement accepted by the customer.</p>
    </article>
  );
}
