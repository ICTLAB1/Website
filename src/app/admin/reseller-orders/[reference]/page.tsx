import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/badge";
import { editSubscriptionDetails, moveResellerOrder, removeResellerInvoice, sendStaffOrderMessage, setOrderChannel, uploadResellerInvoice } from "@/app/admin/reseller-actions";
import { can } from "@/lib/auth/capabilities";
import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL, STAFF_TRANSITIONS } from "@/lib/reseller/status";
import { dateInputValue, formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller order" };

export default async function AdminResellerOrder({ params }: { params: Promise<{ reference: string }> }) {
  const staff = await requireCapability("resellers.read");
  const { reference } = await params;
  const order = await prisma.resellerOrder.findUnique({
    where: { reference },
    include: { customer: true, invoices: { orderBy: { invoiceDate: "desc" } }, messages: { orderBy: { createdAt: "asc" } }, changes: { where: { status: "OPEN" } }, lines: true, events: { orderBy: { createdAt: "desc" } }, reseller: { select: { id: true, contactName: true, contactEmail: true, company: { select: { name: true } } } } },
  });
  if (!order) notFound();
  const next = STAFF_TRANSITIONS[order.status];
  const mayMove = can(staff, "resellers.write");

  return (
    <div className="space-y-8">
      <header>
        <p className="text-meta"><Link href="/admin/reseller-orders" className="text-accent-700">Reseller orders</Link></p>
        <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl">Order {order.reference} <StatusBadge status={ORDER_STATUS_LABEL[order.status]} /></h1>
        <p className="mt-1 text-[14px] text-ink-600">
          <Link href={`/admin/resellers/${order.reseller.id}`} className="text-accent-700">{order.reseller.company.name}</Link> · placed {formatDateTime(order.placedAt)} · {formatMoney(order.totalMinor, order.currency)}{order.currency === "INR" ? " incl. GST" : " (no Indian GST, export)"}
        </p>
      </header>

      <section className="rounded-(--radius-lg) border border-line bg-white p-5">
        <h2 className="text-[15px] font-semibold text-graphite-900">Enter this in Partner Center</h2>
        <dl className="mt-2 grid gap-1 text-[14px] sm:grid-cols-[10rem_1fr]">
          <dt className="text-ink-500">Customer</dt><dd>{order.customer.name}</dd>
          <dt className="text-ink-500">Tenant domain</dt><dd className="font-mono">{order.customer.tenantDomain}</dd>
          <dt className="text-ink-500">Agreement accepted</dt><dd>{order.customer.agreementAcceptedAt ? `${order.customer.agreementAcceptedBy}, ${formatDate(order.customer.agreementAcceptedAt)}` : "Not recorded"}</dd>
          {order.customerRef ? (<><dt className="text-ink-500">Reseller reference</dt><dd>{order.customerRef}</dd></>) : null}
          {order.note ? (<><dt className="text-ink-500">Reseller note</dt><dd className="whitespace-pre-line">{order.note}</dd></>) : null}
        </dl>
        <ul className="mt-4 divide-y divide-line text-[14px]">
          {order.lines.map((l) => (
            <li key={l.id} className="flex flex-wrap justify-between gap-3 py-2">
              <span><span className="font-medium">{l.productName}</span> · {l.variantName} <span className="text-ink-500">({l.sku})</span></span>
              <span className="tabular-nums">{l.seats} seats × {formatMoney(l.unitMinor, order.currency)} = {formatMoney(l.lineMinor, order.currency)}</span>
            </li>
          ))}
        </ul>
      </section>

      {mayMove ? (
        <section className="max-w-2xl space-y-3">
          <h2 className="text-[17px] font-semibold text-graphite-900">Where it is bought</h2>
          <p className="text-[13px] text-ink-600">Staff only. Record the channel, its order number and what you pay per seat, so margin is visible. Nothing here is sent to the channel: place the order in its own portal.</p>
          <AdminForm action={setOrderChannel} submitLabel="Save" pendingLabel="Saving…" variant="outline" compact hidden={{ reference: order.reference }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Channel" name="channel" required><Select name="channel" defaultValue={order.channel}><option value="MANUAL">Not decided</option><option value="PARTNER_CENTER">Microsoft Partner Center (direct)</option><option value="INGRAM">Ingram Micro portal</option><option value="SAVEX">Savex portal</option></Select></Field>
              <Field label="Channel order number" name="channelOrderRef"><Input name="channelOrderRef" defaultValue={order.channelOrderRef ?? ""} maxLength={80} /></Field>
            </div>
            {order.lines.map((l) => (
              <Field key={l.id} label={`Cost per seat (₹): ${l.variantName}`} name={`cost_${l.id}`} hint={`Sold at ${formatMoney(l.unitMinor, order.currency)} per seat. Enter what you pay in rupees.`}><Input name={`cost_${l.id}`} type="number" step="0.01" min={0} defaultValue={l.costUnitMinor != null ? l.costUnitMinor / 100 : ""} /></Field>
            ))}
          </AdminForm>
          {order.lines.every((l) => l.costUnitMinor != null) ? (
            <p className="text-[14px]">Margin: <strong className="tabular-nums">{formatMoney(Math.round(order.lines.reduce((sum, l) => sum + ((l.unitMinor * (order.fxRatePaise ?? 100)) / 100 - l.costUnitMinor!) * l.seats, 0)))}</strong> in rupees, excluding GST{order.fxRatePaise ? ` (sale converted at the rate of the day it was ordered)` : ""}</p>
          ) : null}
        </section>
      ) : null}

      <section className="max-w-2xl space-y-3">
        <h2 className="text-[17px] font-semibold text-graphite-900">Invoices</h2>
        <p className="text-[13px] text-ink-600">Invoices are raised in your accounting software and uploaded here by hand; nothing is generated. The reseller sees each one against this order and is emailed when it is added.</p>
        <ul className="divide-y divide-line rounded-(--radius-lg) border border-line bg-white text-[14px]">
          {order.invoices.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
              <span className="font-medium">{i.number}</span><span className="text-ink-600">{formatDate(i.invoiceDate)}</span><span className="tabular-nums">{formatMoney(i.amountMinor, order.currency)}</span>
              <a href={`/documents/${i.documentRef}`} className="text-accent-700">Open</a>
              {can(staff, "resellers.approve") ? <AdminForm action={removeResellerInvoice} submitLabel="Remove" pendingLabel="Removing…" variant="outline" compact hidden={{ id: i.id }} /> : null}
            </li>
          ))}
          {order.invoices.length === 0 ? <li className="px-4 py-2.5 text-ink-500">None yet.</li> : null}
        </ul>
        {can(staff, "resellers.approve") ? (
          <div className="rounded-(--radius-lg) border border-dashed border-line-strong p-4">
            <AdminForm action={uploadResellerInvoice} submitLabel="Upload invoice" pendingLabel="Uploading…" compact hidden={{ reference: order.reference }}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Invoice number" name="number" required><Input name="number" required maxLength={40} /></Field>
                <Field label="Invoice date" name="invoiceDate" required><Input name="invoiceDate" type="date" required /></Field>
                <Field label={`Invoice total (${order.currency})`} name="amountRupees" required><Input name="amountRupees" type="number" step="0.01" min={0} required /></Field>
                <Field label="File" name="document" required><Input name="document" type="file" required accept=".pdf,.png,.jpg,.jpeg" /></Field>
              </div>
              <Field label="Note" name="note"><Input name="note" maxLength={300} /></Field>
            </AdminForm>
          </div>
        ) : null}
      </section>

      {order.status === "PROVISIONED" && mayMove ? (
        <section className="max-w-2xl space-y-3">
          <h2 className="text-[17px] font-semibold text-graphite-900">Correct subscription details</h2>
          <AdminForm action={editSubscriptionDetails} submitLabel="Save and email the reseller" pendingLabel="Saving…" variant="outline" compact hidden={{ reference: order.reference }}>
            {order.lines.map((l) => (
              <div key={l.id} className="grid gap-3 sm:grid-cols-2">
                <Field label={`${l.variantName}: subscription ID`} name={`sub_${l.id}`} required><Input name={`sub_${l.id}`} required defaultValue={l.subscriptionRef ?? ""} /></Field>
                <Field label="Renews on" name={`renews_${l.id}`}><Input name={`renews_${l.id}`} type="date" defaultValue={dateInputValue(l.renewsAt)} /></Field>
              </div>
            ))}
          </AdminForm>
        </section>
      ) : null}

      <section className="max-w-2xl space-y-3">
        <h2 className="text-[17px] font-semibold text-graphite-900">Conversation with the reseller</h2>
        <ul className="space-y-2">
          {order.messages.map((m) => (
            <li key={m.id} className={m.authorKind === "staff" ? "rounded-(--radius-md) bg-surface-muted px-4 py-3 text-[14px]" : "rounded-(--radius-md) border border-line bg-white px-4 py-3 text-[14px]"}>
              <p className="text-[12px] text-ink-500">{m.authorKind === "staff" ? "TechZoid" : "Reseller"} · {formatDateTime(m.createdAt)}</p>
              <p className="mt-1 whitespace-pre-line">{m.body}</p>
            </li>
          ))}
          {order.messages.length === 0 ? <li className="text-[14px] text-ink-500">No messages.</li> : null}
        </ul>
        {mayMove ? (
          <AdminForm action={sendStaffOrderMessage} submitLabel="Send and email" pendingLabel="Sending…" variant="outline" compact hidden={{ reference: order.reference }}>
            <Field label="Message" name="body" required><Textarea name="body" rows={3} required maxLength={2000} /></Field>
          </AdminForm>
        ) : null}
      </section>

      {order.changes.length > 0 ? <p className="rounded-(--radius-md) bg-warning-50 px-4 py-3 text-[14px] text-warning-800">This order has {order.changes.length} open change request{order.changes.length === 1 ? "" : "s"}. <Link href="/admin/reseller-orders/changes" className="font-medium underline">Answer them</Link>.</p> : null}

      {mayMove && next.length > 0 ? (
        <section className="max-w-2xl space-y-4">
          <h2 className="text-[17px] font-semibold text-graphite-900">Move this order</h2>
          {next.includes("SUBMITTED") ? (
            <AdminForm action={moveResellerOrder} submitLabel="Mark submitted to Microsoft" pendingLabel="Saving…" compact hidden={{ reference: order.reference, to: "SUBMITTED" }}>
              <Field label="Message to the reseller" name="message"><Input name="message" /></Field>
            </AdminForm>
          ) : null}
          {next.includes("PROVISIONED") ? (
            <div className="rounded-(--radius-lg) border border-line bg-white p-4">
              <AdminForm action={moveResellerOrder} submitLabel="Mark provisioned" pendingLabel="Saving…" compact hidden={{ reference: order.reference, to: "PROVISIONED" }}>
                {order.lines.map((l) => (
                  <div key={l.id} className="grid gap-3 sm:grid-cols-2">
                    <Field label={`${l.variantName}: Microsoft subscription ID`} name={`sub_${l.id}`}><Input name={`sub_${l.id}`} required defaultValue={l.subscriptionRef ?? ""} /></Field>
                    <Field label="Renews on" name={`renews_${l.id}`}><Input name={`renews_${l.id}`} type="date" defaultValue={dateInputValue(l.renewsAt)} /></Field>
                  </div>
                ))}
                <Field label="Message to the reseller" name="message"><Input name="message" /></Field>
              </AdminForm>
            </div>
          ) : null}
          {next.includes("NEEDS_ATTENTION") ? (
            <AdminForm action={moveResellerOrder} submitLabel="Flag: needs attention" pendingLabel="Saving…" variant="outline" compact hidden={{ reference: order.reference, to: "NEEDS_ATTENTION" }}>
              <Field label="What is needed (the reseller sees this)" name="message" required><Textarea name="message" rows={2} required /></Field>
            </AdminForm>
          ) : null}
          {next.includes("CANCELLED") ? (
            <AdminForm action={moveResellerOrder} submitLabel="Cancel order and reverse charge" pendingLabel="Cancelling…" variant="danger" compact hidden={{ reference: order.reference, to: "CANCELLED" }}>
              <Field label="Reason (the reseller sees this)" name="message"><Input name="message" /></Field>
            </AdminForm>
          ) : null}
        </section>
      ) : null}

      <section>
        <h2 className="text-[15px] font-semibold text-graphite-900">History</h2>
        <ul className="mt-2 space-y-1.5 text-[14px] text-ink-700">
          {order.events.map((e) => <li key={e.id}><span className="text-ink-500">{formatDateTime(e.createdAt)}</span> · {e.actorKind} · {e.message}</li>)}
        </ul>
      </section>
    </div>
  );
}
