import { notFound } from "next/navigation";

import { AdminForm } from "@/components/admin/admin-form";
import { StatusBadge } from "@/components/ui/badge";
import Link from "next/link";
import { Field, Input, Select } from "@/components/ui/form";
import { cancelResellerOrder, requestSubscriptionChange, sendOrderMessage } from "@/app/partner/actions";
import { Textarea } from "@/components/ui/form";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL, ORDER_STEPS, resellerMayCancel, stepIndex } from "@/lib/reseller/status";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Order" };

export default async function PartnerOrder({ params }: { params: Promise<{ reference: string }> }) {
  const user = await requireUser("/partner/orders");
  const { reference } = await params;
  const order = await prisma.resellerOrder.findFirst({
    where: { reference, reseller: { companyId: user.companyId ?? "none" } },
    include: { customer: true, invoices: { orderBy: { invoiceDate: "desc" } }, messages: { orderBy: { createdAt: "asc" } }, changes: { orderBy: { createdAt: "desc" } }, lines: true, events: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) notFound();
  const at = stepIndex(order.status);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-graphite-900">Order {order.reference}</h2>
          <p className="text-[16px] text-ink-600">{order.customer.name} · placed {formatDate(order.placedAt)}</p>
        </div>
        <StatusBadge status={ORDER_STATUS_LABEL[order.status]} />
      </header>

      <ol className="flex flex-wrap gap-2" aria-label="Progress">
        {ORDER_STEPS.map((step, index) => (
          <li key={step.status} className={index <= at ? "rounded-full bg-graphite-900 px-3 py-1 text-[15px] text-white" : "rounded-full bg-ink-100 px-3 py-1 text-[15px] text-ink-600"}>{step.label}</li>
        ))}
        {order.status === "NEEDS_ATTENTION" ? <li className="rounded-full bg-warning-50 px-3 py-1 text-[15px] text-warning-800">Needs attention</li> : null}
        {order.status === "CANCELLED" ? <li className="rounded-full bg-danger-50 px-3 py-1 text-[15px] text-danger-700">Cancelled</li> : null}
      </ol>

      <div className="scroll-x rounded-(--radius-lg) border border-line bg-white">
        <table className="w-full min-w-[560px] text-left text-[16px]">
          <thead className="border-b border-line text-[13.5px] uppercase tracking-wide text-ink-500">
            <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3 text-right">Seats</th><th className="px-4 py-3 text-right">Unit</th><th className="px-4 py-3 text-right">Line</th><th className="px-4 py-3">Subscription</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {order.lines.map((line) => (
              <tr key={line.id}>
                <td className="px-4 py-3"><p className="font-medium">{line.productName}</p><p className="text-[13.5px] text-ink-500">{line.variantName}</p></td>
                <td className="px-4 py-3 text-right tabular-nums">{line.seats}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(line.unitMinor, order.currency)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(line.lineMinor, order.currency)}</td>
                <td className="px-4 py-3 text-[15px] text-ink-600">{line.subscriptionRef ?? "Pending"}{line.renewsAt ? <span className="block text-ink-500">Renews {formatDate(line.renewsAt)}</span> : null}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-line text-[16px] tabular-nums">
            <tr><td colSpan={3} className="px-4 py-2 text-right text-ink-600">Subtotal</td><td className="px-4 py-2 text-right">{formatMoney(order.subtotalMinor, order.currency)}</td><td /></tr>
            <tr><td colSpan={3} className="px-4 py-2 text-right text-ink-600">{order.currency === "INR" ? "GST" : "Tax"}</td><td className="px-4 py-2 text-right">{order.taxMinor === 0 && order.currency !== "INR" ? "None (export)" : formatMoney(order.taxMinor, order.currency)}</td><td /></tr>
            <tr><td colSpan={3} className="px-4 py-2 text-right font-semibold">Total</td><td className="px-4 py-2 text-right font-semibold">{formatMoney(order.totalMinor, order.currency)}</td><td /></tr>
          </tfoot>
        </table>
      </div>

      {order.customerRef ? <p className="text-[16px] text-ink-600">Your reference: <strong>{order.customerRef}</strong></p> : null}
      {order.invoices.length > 0 ? (
        <section>
          <h3 className="text-[16.5px] font-semibold text-graphite-900">Invoices</h3>
          <ul className="mt-2 divide-y divide-line rounded-(--radius-lg) border border-line bg-white text-[16px]">
            {order.invoices.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                <span className="font-medium">{i.number}</span><span className="text-ink-600">{formatDate(i.invoiceDate)}</span><span className="tabular-nums">{formatMoney(i.amountMinor, order.currency)}</span>
                <a href={`/documents/${i.documentRef}`} className="font-medium text-accent-700">Download</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <p><Link href={`/partner/marketplace?reorder=${order.reference}`} className="text-[16px] font-medium text-accent-700">Order the same again</Link></p>

      {order.status === "PROVISIONED" ? (
        <section className="space-y-4">
          <h3 className="text-[16.5px] font-semibold text-graphite-900">Change a subscription</h3>
          <p className="text-[15px] text-ink-600">To add seats, place a new order from the marketplace. Reductions and cancellations follow Microsoft&rsquo;s rules on timing, so we confirm each one.</p>
          {order.lines.map((line) => {
            const open = order.changes.find((c) => c.lineId === line.id && c.status === "OPEN");
            return (
              <div key={line.id} className="rounded-(--radius-lg) border border-line bg-white p-4">
                <p className="text-[16px] font-medium">{line.productName} · {line.variantName} <span className="text-ink-500">({line.seats} seats)</span></p>
                {open ? <p className="mt-2 text-[15px] text-ink-600">Request open: {open.kind.toLowerCase().replace("_", " ")}{open.seats ? ` to ${open.seats} seats` : ""}. We will reply here.</p> : (
                  <div className="mt-3">
                    <AdminForm action={requestSubscriptionChange} submitLabel="Send request" pendingLabel="Sending…" variant="outline" compact hidden={{ lineId: line.id }}>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <Field label="Request" name="kind" required><Select name="kind" defaultValue="REDUCE_SEATS"><option value="REDUCE_SEATS">Reduce seats</option><option value="CANCEL">Cancel subscription</option><option value="RENEW">Renew</option><option value="OTHER">Something else</option></Select></Field>
                        <Field label="Seats to keep" name="seats" hint="Reduce seats only"><Input name="seats" type="number" min={1} max={line.seats - 1} /></Field>
                        <Field label="Note" name="note"><Input name="note" maxLength={1000} /></Field>
                      </div>
                    </AdminForm>
                  </div>
                )}
              </div>
            );
          })}
          {order.changes.filter((c) => c.status !== "OPEN").map((c) => (
            <p key={c.id} className="text-[15px] text-ink-600">{formatDate(c.resolvedAt)} · {c.kind.toLowerCase().replace("_", " ")} {c.status === "DONE" ? "completed" : "declined"}: {c.resolution}</p>
          ))}
        </section>
      ) : null}

      <section>
        <h3 className="text-[16.5px] font-semibold text-graphite-900">History</h3>
        <ul className="mt-2 space-y-2">
          {order.events.map((event) => (
            <li key={event.id} className="text-[16px] text-ink-700">
              <span className="text-ink-500">{formatDateTime(event.createdAt)}</span> · {event.message}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-[16.5px] font-semibold text-graphite-900">Messages</h3>
        <ul className="mt-2 space-y-2">
          {order.messages.map((m) => (
            <li key={m.id} className={m.authorKind === "staff" ? "rounded-(--radius-md) bg-surface-muted px-4 py-3 text-[16px]" : "rounded-(--radius-md) border border-line bg-white px-4 py-3 text-[16px]"}>
              <p className="text-[13.5px] text-ink-500">{m.authorKind === "staff" ? "TechZoid" : "You"} · {formatDateTime(m.createdAt)}</p>
              <p className="mt-1 whitespace-pre-line">{m.body}</p>
            </li>
          ))}
          {order.messages.length === 0 ? <li className="text-[16px] text-ink-500">No messages. Ask us anything about this order.</li> : null}
        </ul>
        <div className="mt-3 max-w-xl">
          <AdminForm action={sendOrderMessage} submitLabel="Send message" pendingLabel="Sending…" variant="outline" compact hidden={{ reference: order.reference }}>
            <Field label="Message" name="body" required><Textarea name="body" rows={3} required maxLength={2000} /></Field>
          </AdminForm>
        </div>
      </section>

      {resellerMayCancel(order.status) ? (
        <AdminForm action={cancelResellerOrder} submitLabel="Withdraw this order" pendingLabel="Withdrawing…" variant="outline" compact hidden={{ reference: order.reference }} />
      ) : null}
    </div>
  );
}
