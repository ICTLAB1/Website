"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useIsUaeSite } from "@/components/enquiry/uae-site";

const LINKS = [
  { href: "/account", label: "Overview", exact: true },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/company", label: "Company" },
  { href: "/account/enquiries", label: "Enquiries" },
  { href: "/account/quotes", label: "Quotes" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/licences", label: "Licences" },
  { href: "/account/devices", label: "Devices" },
  { href: "/account/renewals", label: "Renewals" },
  { href: "/account/reviews", label: "Reviews" },
  { href: "/account/support", label: "Support" },
];

/** What the UAE panel has: no orders, licences, renewals, devices, company or review pages. */
const UAE_LINKS = new Set(["/account", "/account/profile", "/account/enquiries", "/account/quotes", "/account/support"]);

export function AccountNav() {
  const pathname = usePathname();
  const uae = useIsUaeSite();
  const links = uae ? LINKS.filter((link) => UAE_LINKS.has(link.href)) : LINKS;
  const list = useRef<HTMLUListElement>(null);

  // On a phone the menu is a strip that scrolls sideways: bring the current page's tab into view.
  useEffect(() => {
    const strip = list.current;
    const current = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!strip || !current) return;
    strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label="Account" className="lg:sticky lg:top-32">
      {/* Horizontal scroller on small screens, vertical list from lg up. */}
      <ul ref={list} className="scroll-x relative flex gap-1 rounded-(--radius-lg) border border-line bg-white p-1.5 shadow-[0_8px_24px_-18px_rgba(11,42,91,0.35)] lg:flex-col lg:gap-0.5">
        {links.map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname.startsWith(link.href);
          return (
            <li key={link.href} className="shrink-0 lg:shrink">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block whitespace-nowrap rounded-(--radius-md) border-l-[3px] px-3 py-2.5 text-body transition-colors",
                  active
                    ? "border-career-orange bg-career-navy font-medium text-white"
                    : "border-transparent text-ink-700 hover:bg-career-mist hover:text-graphite-900",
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
