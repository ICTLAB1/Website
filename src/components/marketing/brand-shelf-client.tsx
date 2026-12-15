"use client";

import { BUY_BUTTON_LABEL } from "@/lib/checkout";
import Link from "next/link";
import { useMemo, useState } from "react";

/**
 * The interactive part of the brand shelf: family filter and a text search over products
 * the server has already priced. Nothing here knows a price or a family — it filters what
 * it is given, so a product added to the catalogue appears here with no edit.
 */
export type ShelfProduct = {
  slug: string;
  name: string;
  description: string;
  group: string;
  /** "₹10,320" — null when the catalogue holds no price. */
  price: string | null;
  term: string | null;
  gstIncl: string | null;
  buyHref: string | null;
};

export type ShelfGroup = { key: string; name: string; blurb: string };

export function BrandShelfClient({
  brandName,
  accent,
  groups,
  products,
  catalogueHref,
}: {
  brandName: string;
  accent: string;
  groups: ShelfGroup[];
  products: ShelfProduct[];
  catalogueHref: string;
}) {
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const visible = useMemo(
    () =>
      products.filter(
        (product) =>
          (active === "all" || product.group === active) &&
          (needle === "" || `${product.name} ${product.description}`.toLowerCase().includes(needle)),
      ),
    [products, active, needle],
  );
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) map.set(product.group, (map.get(product.group) ?? 0) + 1);
    return map;
  }, [products]);

  const shownGroups = groups.filter((group) => visible.some((product) => product.group === group.key));

  const row = (selected: boolean) =>
    `flex min-h-10 shrink-0 items-center justify-between gap-3 rounded-(--radius-md) px-3 text-left text-[16px] font-medium transition-colors ${
      selected ? "bg-shop-blue-700 text-white" : "text-ink-700 hover:bg-surface-muted hover:text-shop-blue-700"
    }`;

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      {/* The filters, as a sidebar the way a shop has them: search, then the product families with counts. */}
      <aside aria-label={`Filter ${brandName} products`} className="lg:sticky lg:top-40">
        <div className="rounded-(--radius-lg) border border-line bg-white p-4">
          <label className="block">
            <span className="sr-only">Search {brandName} products</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${brandName} products`}
              className="min-h-11 w-full rounded-(--radius-md) border border-line bg-white px-3 text-[16px] text-graphite-900 placeholder:text-ink-500 focus:border-shop-blue-600 focus:outline-none"
            />
          </label>
          <h3 className="mt-4 text-[16px] font-bold text-graphite-900">Categories</h3>
          <div role="group" aria-label={`${brandName} product families`} className="mt-2 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible">
            <button
              type="button"
              aria-pressed={active === "all"}
              onClick={() => setActive("all")}
              className={row(active === "all")}
            >
              <span>All</span>
              <span className="text-label opacity-90">{products.length}</span>
            </button>
            {groups
              .filter((group) => counts.has(group.key))
              .map((group) => (
                <button
                  key={group.key}
                  type="button"
                  aria-pressed={active === group.key}
                  onClick={() => setActive(group.key)}
                  className={row(active === group.key)}
                >
                  <span>{group.name}</span>
                  <span className="text-label opacity-90">{counts.get(group.key)}</span>
                </button>
              ))}
          </div>
        </div>
      </aside>

      <div className="mt-6 min-w-0 lg:mt-0">
      <p className="text-[16px] text-ink-600" aria-live="polite">
        Showing {visible.length} of {products.length} products. Prices are per user unless stated, indicative and exclude GST.
      </p>

      {visible.length === 0 ? (
        <div className="mt-8 rounded-(--radius-lg) border border-line bg-white p-8 text-center">
          <p className="text-[17.5px] font-medium text-graphite-900">No {brandName} product matches “{query}”.</p>
          <p className="mt-1 text-[16px] text-ink-600">
            We can source products that are not listed. <Link href="/enquiry" className="text-accent-700 underline underline-offset-2">Tell us what you need</Link>,
            or <Link href={catalogueHref} className="text-accent-700 underline underline-offset-2">search the full catalogue</Link>.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {shownGroups.map((group) => {
            const items = visible.filter((product) => product.group === group.key);
            return (
              <section key={group.key} aria-labelledby={`shelf-${group.key}`}>
                <div className="flex items-center gap-3 border-l-4 pl-4" style={{ borderColor: accent }}>
                  <div>
                    <h3 id={`shelf-${group.key}`} className="text-[1.3rem] font-bold text-graphite-900">
                      {group.name}
                    </h3>
                    <p className="text-[16px] text-ink-600">{group.blurb}</p>
                  </div>
                </div>
                <ul className="mt-5 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                  {items.map((product) => (
                    <li key={product.slug} className="flex flex-col rounded-(--radius-lg) border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                      <Link href={`/products/${product.slug}`} className="text-[17.5px] font-semibold text-graphite-900 hover:text-accent-700">
                        {product.name}
                      </Link>
                      <p className="mt-1.5 line-clamp-3 text-[13.5px] leading-relaxed text-ink-600">{product.description}</p>
                      <div className="mt-auto pt-4">
                        {product.price ? (
                          <p>
                            <span className="text-[1.5rem] font-bold text-graphite-900">{product.price}</span>
                            <span className="ml-1.5 text-[15px] text-ink-600">{product.term}</span>
                            <span className="block text-[13.5px] text-ink-500">
                              excl. GST{product.gstIncl ? ` · ${product.gstIncl} incl.` : ""}
                            </span>
                          </p>
                        ) : (
                          <p>
                            <span className="text-[1.15rem] font-bold text-graphite-900">Get today&apos;s price</span>
                            <span className="block text-[13.5px] text-ink-500">Quoted on a written quotation</span>
                          </p>
                        )}
                        <div className="mt-3 flex gap-2">
                          {product.buyHref ? (
                            <Link
                              href={product.buyHref}
                              rel="nofollow"
                              prefetch={false}
                              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-(--radius-md) bg-accent-700 px-3 text-[16px] font-semibold text-white hover:bg-accent-800"
                            >
                              {BUY_BUTTON_LABEL}
                            </Link>
                          ) : (
                            <Link
                              href="/enquiry"
                              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-(--radius-md) bg-accent-700 px-3 text-[16px] font-semibold text-white hover:bg-accent-800"
                            >
                              Get a quote
                            </Link>
                          )}
                          <Link
                            href={`/products/${product.slug}`}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-(--radius-md) border border-line bg-white px-3 text-[16px] font-medium text-graphite-900 hover:border-graphite-300"
                          >
                            Details
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}
