"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/partner", label: "Dashboard", exact: true },
  { href: "/partner/marketplace", label: "Marketplace" },
  { href: "/partner/customers", label: "Customers" },
  { href: "/partner/orders", label: "Orders" },
  { href: "/partner/renewals", label: "Renewals" },
  { href: "/partner/invoices", label: "Invoices" },
  { href: "/partner/statement", label: "Statement" },
  { href: "/partner/reports", label: "Reports" },
  { href: "/partner/account", label: "Account" },
];

export function PartnerNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Partner portal" className="scroll-x">
      <ul className="flex gap-1 rounded-(--radius-lg) border border-line bg-white p-1.5">
        {LINKS.map((link) => {
          const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-(--radius-md) px-3.5 py-2 text-[16px] font-medium",
                  active ? "bg-graphite-900 text-white" : "text-ink-600 hover:bg-surface-muted",
                )}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
