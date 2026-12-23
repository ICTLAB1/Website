import Link from "next/link";

import { NavButton } from "@/components/catalogue/nav-button";
import { CATEGORY_LANDING } from "@/lib/catalogue/clean-links";

/**
 * The way into one catalogue category from a card, a chip or a tile.
 *
 * A category that has a landing page of its own links to it, as a normal link. One that does not still has to be
 * reachable for a visitor, but its filtered view (`/products?category=…`) must not be an address the site advertises
 * to crawlers, so it is a button that opens the view with the router.
 */
export function CategoryEntry({
  slug,
  className,
  children,
}: {
  slug: string;
  className?: string;
  children: React.ReactNode;
}) {
  const landing = CATEGORY_LANDING[slug];
  if (landing) {
    return (
      <Link href={landing} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <NavButton href={`/products?category=${encodeURIComponent(slug)}`} className={`${className ?? ""} text-left`}>
      {children}
    </NavButton>
  );
}
