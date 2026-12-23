"use client";

import { useRouter } from "next/navigation";

/**
 * A control that changes the catalogue view (a filter, a sort order, a chip's ×).
 *
 * It is a button, not a link, on purpose. A link carries an address a crawler can follow, and every filter value on
 * every listing multiplied into hundreds of thousands of `/products?…` addresses that Search Console reported as
 * crawled. A button has no address to follow. Clicking it navigates with the router exactly as the link did, so the
 * address bar, the back button and shareable URLs behave the same.
 *
 * Plain links stay for pagination and for anything that is a real page.
 */
export function NavButton({
  href,
  className,
  pressed,
  children,
}: {
  href: string;
  className?: string;
  /** For a filter that is on or off; omit for a one-way action such as removing a chip. */
  pressed?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <button type="button" className={className} aria-pressed={pressed} onClick={() => router.push(href)}>
      {children}
    </button>
  );
}
