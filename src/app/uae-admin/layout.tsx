import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireUaeStaff } from "@/lib/auth/guards";
import { getRegion } from "@/lib/region-server";

export const metadata: Metadata = {
  title: { default: "UAE admin", template: "%s | UAE admin" },
  robots: { index: false, follow: false, nocache: true },
};

/**
 * The admin of techzoid.ae. The proxy serves it at /admin on the UAE host only; on the Indian host it is a 404.
 * Every page under it passes through this layout, which requires a signed-in UAE staff account (region AE).
 */
export default async function UaeAdminLayout({ children }: { children: React.ReactNode }) {
  if ((await getRegion()) !== "AE") notFound();
  const user = await requireUaeStaff();
  return (
    <div className="min-h-dvh bg-career-mist">
      <header className="bg-career-navy-dark px-4 py-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/admin" className="text-[16px] font-semibold !text-white">
              techzoid.ae admin
            </Link>
            <nav aria-label="UAE admin" className="flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
              <Link href="/admin" className="text-white/85 hover:text-white hover:underline">
                Overview
              </Link>
              <Link href="/admin/enquiries" className="text-white/85 hover:text-white hover:underline">
                Enquiries
              </Link>
              <Link href="/admin/quotes" className="text-white/85 hover:text-white hover:underline">
                Quotations
              </Link>
              <Link href="/admin/customers" className="text-white/85 hover:text-white hover:underline">
                Customers
              </Link>
              <Link href="/admin/products" className="text-white/85 hover:text-white hover:underline">
                Products
              </Link>
              <Link href="/admin/categories" className="text-white/85 hover:text-white hover:underline">
                Categories
              </Link>
              <Link href="/admin/posts" className="text-white/85 hover:text-white hover:underline">
                Blog
              </Link>
              <Link href="/admin/pages" className="text-white/85 hover:text-white hover:underline">
                Pages
              </Link>
              <Link href="/admin/prices" className="text-white/85 hover:text-white hover:underline">
                Prices
              </Link>
              <Link href="/" className="text-white/85 hover:text-white hover:underline">
                View site
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-[13px] text-white/80">
            <span>{user.name}</span>
            <SignOutButton tone="onDark" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 lg:py-8">{children}</main>
    </div>
  );
}
