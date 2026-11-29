import Link from "next/link";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/states";
import { answerResellerChange } from "@/app/admin/reseller-actions";
import { can } from "@/lib/auth/capabilities";
import { requireCapability } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseller change requests" };

export default async function AdminResellerChanges() {
  const staff = await requireCapability("resellers.read");
  const requests = await prisma.resellerChangeRequest.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    include: { order: { select: { reference: true, customer: { select: { name: true, tenantDomain: true } } } }, line: { select: { productName: true, variantName: true, seats: true, subscriptionRef: true } }, reseller: { select: { company: { select: { name: true } } } } },
  });
  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <p className="text-meta"><Link href="/admin/reseller-orders" className="text-accent-700">Reseller orders</Link></p>
        <h1 className="mt-1 text-2xl">Change requests</h1>
        <p className="mt-2 text-[14px] text-ink-600">Reductions, cancellations and renewals on subscriptions already provisioned. Do the change in the channel first (Microsoft only allows some within set windows), then answer here. Adding seats is a normal new order.</p>
      </header>
      {requests.length === 0 ? <EmptyState title="Nothing waiting" description="Requests appear here when a reseller asks for a change." /> : (
        <ul className="space-y-4">
          {requests.map((r) => (
            <li key={r.id} className="rounded-(--radius-lg) border border-line bg-white p-5">
              <p className="text-[15px] font-semibold text-graphite-900">{r.kind.toLowerCase().replace("_", " ")}{r.seats ? ` to ${r.seats} seats` : ""} <span className="font-normal text-ink-600">· {r.reseller.company.name} · {r.order.customer.name}</span></p>
              <p className="mt-1 text-[14px] text-ink-700">{r.line.productName}, {r.line.variantName}, {r.line.seats} seats · subscription <span className="font-mono">{r.line.subscriptionRef}</span> · tenant <span className="font-mono">{r.order.customer.tenantDomain}</span></p>
              <p className="mt-1 text-[13px] text-ink-500">Order <Link href={`/admin/reseller-orders/${r.order.reference}`} className="text-accent-700">{r.order.reference}</Link> · asked {formatDateTime(r.createdAt)}</p>
              {r.note ? <p className="mt-2 whitespace-pre-line text-[14px]">&ldquo;{r.note}&rdquo;</p> : null}
              {can(staff, "resellers.write") ? (
                <div className="mt-4 border-t border-line pt-4">
                  <AdminForm action={answerResellerChange} submitLabel="Answer" pendingLabel="Saving…" compact hidden={{ id: r.id }}>
                    <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                      <Field label="Outcome" name="outcome" required><Select name="outcome" defaultValue="DONE"><option value="DONE">Done</option><option value="REJECTED">Declined</option></Select></Field>
                      <Field label="What the reseller will read" name="resolution" required><Input name="resolution" required maxLength={500} /></Field>
                    </div>
                  </AdminForm>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
