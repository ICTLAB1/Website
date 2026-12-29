import Link from "next/link";
import { absoluteUrl, jsonLdHtml } from "@/lib/seo";

export type Crumb = { label: string; href?: string };

/**
 * The crumbs the structured data lists. Google requires an address on every item except the last, so a crumb in the
 * middle of the trail that has no page of its own (a category with no landing page) stays in the visible trail as text
 * and is left out of the markup. The rest are numbered again from one.
 */
export function structuredCrumbs(items: Crumb[]): Crumb[] {
  return items.filter((item, index) => Boolean(item.href) || index === items.length - 1);
}

/**
 * Renders the visible trail and the matching BreadcrumbList structured data
 * from one source, so the two can never drift apart.
 */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  const base = absoluteUrl("/");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: structuredCrumbs(items).map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: `${base}${item.href}` } : {}),
    })),
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="min-w-0 max-w-full">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 py-3 text-[15px] text-ink-500">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
                {item.href && !isLast ? (
                  <Link href={item.href} className="hover:text-accent-700 hover:underline">
                    {item.label}
                  </Link>
                ) : (
                  <span className={isLast ? "font-medium text-ink-700" : undefined} aria-current={isLast ? "page" : undefined}>
                    {item.label}
                  </span>
                )}
                {!isLast ? (
                  <span aria-hidden="true" className="text-ink-300">
                    /
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </nav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
    </>
  );
}
