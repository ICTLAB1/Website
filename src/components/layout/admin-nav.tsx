"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const SECTIONS: Array<{
  heading: string;
  links: Array<{ href: string; label: string; adminOnly?: boolean }>;
}> = [
  {
    heading: "Overview",
    links: [{ href: "/admin", label: "Dashboard" }],
  },
  {
    heading: "Sales",
    links: [
      /*
       * Above enquiries, because it is the screen somebody opens first.
       *
       * An enquiry is one thing a customer sent; the pipeline is everything
       * being worked on, inbound and not. Ordering it second would say the
       * business is what arrives in its inbox.
       */
      { href: "/admin/pipeline", label: "Pipeline" },
      { href: "/admin/follow-ups", label: "Follow-ups" },
      { href: "/admin/enquiries", label: "Enquiries" },
      { href: "/admin/quotes", label: "Quotes" },
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/resellers", label: "Resellers" },
      { href: "/admin/reseller-orders", label: "Reseller orders" },
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/organisations", label: "Organisations" },
      { href: "/admin/renewals", label: "Renewals" },
      { href: "/admin/devices", label: "Devices" },
      { href: "/admin/support", label: "Support" },
      /*
       * Under Sales rather than Content, and open to SALES rather than
       * admin-only. A pending review is a customer waiting on somebody, which
       * is the same shape of thing as an enquiry — and a queue only an
       * administrator can clear is a queue that sits for a week.
       */
      { href: "/admin/reviews", label: "Reviews" },
      /*
       * Admin-only, like the audit log and for the same reason: a visitor
       * typed these words expecting them to reach this business, not
       * everybody in it.
       */
      {
        href: "/admin/conversations",
        label: "Chat conversations",
        adminOnly: true,
      },
    ],
  },
  {
    heading: "Catalogue",
    links: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/prices", label: "Prices" },
      { href: "/admin/categories", label: "Categories", adminOnly: true },
      { href: "/admin/brands", label: "Brands", adminOnly: true },
    ],
  },
  {
    heading: "Content",
    links: [
      { href: "/admin/pages", label: "Pages", adminOnly: true },
      { href: "/admin/navigation", label: "Navigation", adminOnly: true },
      { href: "/admin/services", label: "Services", adminOnly: true },
      { href: "/admin/faqs", label: "FAQs", adminOnly: true },
      { href: "/admin/banners", label: "Campaigns", adminOnly: true },
      { href: "/admin/posts", label: "Articles", adminOnly: true },
      { href: "/admin/jobs", label: "Jobs", adminOnly: true },
      { href: "/admin/testimonials", label: "Testimonials", adminOnly: true },
      { href: "/admin/industries", label: "Industries", adminOnly: true },
      { href: "/admin/clients", label: "Customer logos", adminOnly: true },
      { href: "/admin/caseStudies", label: "Case studies", adminOnly: true },
      { href: "/admin/team", label: "Team", adminOnly: true },
    ],
  },
  {
    heading: "Administration",
    links: [
      { href: "/admin/users", label: "Staff users", adminOnly: true },
      { href: "/admin/settings", label: "Settings", adminOnly: true },
      { href: "/admin/audit-log", label: "Audit log", adminOnly: true },
    ],
  },
];

export function AdminNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();

  return (
    /*
     * Not sticky itself. The sidebar around it is the sticky element, so that
     * the sign-out button beneath travels with the menu instead of being
     * overrun by it — which is what happened when only this nav was pinned.
     */
    <nav aria-label="Admin">
      <div className="scroll-x lg:overflow-visible">
        <div className="flex min-w-max gap-6 lg:min-w-0 lg:flex-col lg:gap-6">
          {SECTIONS.map((section) => {
            const links = section.links.filter(
              (link) => !link.adminOnly || isAdmin,
            );
            if (links.length === 0) return null;

            return (
              <div key={section.heading}>
                <p className="mb-2 hidden text-label font-semibold uppercase tracking-[0.1em] text-[#ffb27a] lg:block">
                  {section.heading}
                </p>
                <ul className="flex gap-1 lg:flex-col lg:gap-0.5">
                  {links.map((link) => {
                    const active =
                      link.href === "/admin"
                        ? pathname === "/admin"
                        : pathname.startsWith(link.href);
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "block whitespace-nowrap rounded-(--radius-md) border-l-[3px] px-3 py-2 text-meta transition-colors",
                            active
                              ? "border-career-orange bg-white/15 font-medium text-white"
                              : "border-transparent text-white/85 hover:bg-white/10 hover:text-white",
                          )}
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
