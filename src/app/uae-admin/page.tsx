import type { Metadata } from "next";
import Link from "next/link";

import { requireUaeStaff } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { dirhamField } from "@/lib/admin/uae-price-rows";
import { uaeEnquiryCounts } from "@/lib/queries/uae-admin";

export const metadata: Metadata = { title: "Overview" };

export default async function UaeAdminHome() {
  await requireUaeStaff();
  const [options, priced, recent, enquiryCounts, customers] = await Promise.all([
    prisma.productVariant.count({ where: { deletedAt: null, product: { status: "ACTIVE", deletedAt: null } } }),
    prisma.uaePrice.count(),
    prisma.uaePriceChange.findMany({ orderBy: { changedAt: "desc" }, take: 10 }),
    uaeEnquiryCounts(),
    prisma.user.count({ where: { role: "CUSTOMER", region: "AE", deletedAt: null } }),
  ]);
  const openEnquiries = Object.entries(enquiryCounts)
    .filter(([status]) => status === "SUBMITTED" || status === "UNDER_REVIEW")
    .reduce((sum, [, count]) => sum + (count ?? 0), 0);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl">techzoid.ae admin</h1>
        <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-600">
          This panel is for the UAE site only. The prices here are in dirhams and are kept apart from the Indian rupee prices: changing one
          never changes the other.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Link href="/admin/enquiries" className="rounded-(--radius-lg) border border-line bg-white p-5 hover:border-graphite-900">
          <p className="text-meta text-ink-600">New enquiries</p>
          <p className="mt-1 text-2xl font-semibold">{openEnquiries}</p>
        </Link>
        <Link href="/admin/customers" className="rounded-(--radius-lg) border border-line bg-white p-5 hover:border-graphite-900">
          <p className="text-meta text-ink-600">Customers</p>
          <p className="mt-1 text-2xl font-semibold">{customers}</p>
        </Link>
        <div className="rounded-(--radius-lg) border border-line bg-white p-5">
          <p className="text-meta text-ink-600">Product options</p>
          <p className="mt-1 text-2xl font-semibold">{options}</p>
        </div>
        <div className="rounded-(--radius-lg) border border-line bg-white p-5">
          <p className="text-meta text-ink-600">With a UAE price</p>
          <p className="mt-1 text-2xl font-semibold">{priced}</p>
        </div>
        <Link href="/admin/prices" className="rounded-(--radius-lg) border border-line bg-white p-5 hover:border-graphite-900">
          <p className="text-meta text-ink-600">Edit</p>
          <p className="mt-1 text-lg font-semibold">UAE prices &rarr;</p>
        </Link>
      </div>
      <section className="rounded-(--radius-lg) border border-line bg-white p-5">
        <h2 className="text-[15px] font-semibold">Latest price changes</h2>
        {recent.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-600">No UAE price has been set yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-[14px]">
            {recent.map((change) => (
              <li key={change.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="font-mono text-[12.5px]">{change.sku}</span>
                <span>
                  AED {change.fromFils === null ? "none" : dirhamField(change.fromFils)} &rarr; {change.toFils === 0 ? "price on request" : dirhamField(change.toFils)}
                </span>
                <span className="text-ink-500">{change.changedAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
