import Link from "next/link";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { Field, Textarea } from "@/components/ui/form";
import { importResellerSheet } from "@/app/admin/reseller-actions";
import { can } from "@/lib/auth/capabilities";
import { requireCapability } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Import distributor results" };

export default async function AdminResellerImport() {
  const staff = await requireCapability("resellers.read");
  return (
    <div className="max-w-3xl space-y-5">
      <header>
        <p className="text-meta"><Link href="/admin/reseller-orders" className="text-accent-700">Reseller orders</Link></p>
        <h1 className="mt-1 text-2xl">Import distributor results</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-600">Ingram Micro and Savex are not connected by API. After placing orders in their portals, paste a sheet of the results here and the orders update together. The first row is a header. Columns can be in any order:</p>
      </header>
      <pre className="overflow-x-auto rounded-(--radius-md) bg-ink-100 p-4 text-[13px]">{`Order,Status,Distributor order,SKU,Subscription,Renews
RSO-2026-ABC123,Submitted,ING-99812,,,
RSO-2026-DEF456,Provisioned,SVX-4410,MS-M365-BB-A1,6f2c-subscription-id,2027-11-29`}</pre>
      <p className="text-[13px] text-ink-600">Status is Submitted, Provisioned or Needs attention (or blank to only record the distributor number). Provisioned needs a subscription ID for each line (one row per SKU if an order has several). Every row&rsquo;s outcome is reported; rows that cannot be applied are listed, not skipped silently. Resellers are emailed on each status change.</p>
      {can(staff, "resellers.write") ? (
        <AdminForm action={importResellerSheet} submitLabel="Apply results" pendingLabel="Applying…">
          <Field label="Pasted sheet (CSV or tab separated)" name="sheet" required><Textarea name="sheet" rows={10} required className="font-mono text-[13px]" /></Field>
        </AdminForm>
      ) : <p className="text-[14px] text-ink-600">You can view this page but not import.</p>}
    </div>
  );
}
