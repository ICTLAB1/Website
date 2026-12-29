import { withRegionPrices } from "@/lib/queries/region-prices";
import Link from "next/link";
import { TiltGroup } from "@/components/ui/tilt-group";
import { CategoryEntry } from "@/components/catalogue/category-entry";

import { ProductTile } from "@/components/marketing/product-tile";
import { Shelf } from "@/components/marketing/shelf";
import { isHardware } from "@/lib/catalogue/hardware";
import { getDisplayCurrency } from "@/lib/display-currency";
import { tags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { cached } from "@/lib/queries/cached";
import { getFeaturedProducts, getPopularProducts, productListSelect, type ProductListItem } from "@/lib/queries/catalogue";
import { ratingsForProducts } from "@/lib/queries/reviews";

/**
 * Three shelves of products under the homepage opening: what sells most, the
 * picks we feature, and what was added last. Software only — hardware has its
 * own pages and a photograph-led card — and each shelf drops a product that has
 * no variant at all, so a tile is never empty.
 *
 * Every figure on a tile comes from the catalogue (see `ProductTile`); there is
 * no ordering here that a visitor could mistake for a claim about quality other
 * than the labels it carries.
 */
async function newestProductsUncached(limit: number): Promise<ProductListItem[]> {
  return prisma.product.findMany({
    where: { status: "ACTIVE", deletedAt: null, formFactor: null },
    select: productListSelect,
    orderBy: [{ createdAt: "desc" }],
    take: limit,
  });
}

function software(products: ProductListItem[], limit: number): ProductListItem[] {
  return products.filter((product) => !isHardware(product) && product.variants.length > 0).slice(0, limit);
}

const BANNERS = [
  { href: "/microsoft-365", brand: "Microsoft", title: "Stay connected, stay productive", body: "Microsoft 365 plans for teams of every size.", cta: "See Microsoft 365", from: "from-sky-50", to: "to-blue-100" },
  { href: "/adobe", brand: "Adobe", title: "Powerful creative tools for teams", body: "Creative Cloud and Acrobat for teams.", cta: "See Adobe", from: "from-rose-50", to: "to-orange-100" },
  { href: "/autodesk", brand: "Autodesk", title: "Design anything, build everything", body: "AutoCAD, Revit and the Autodesk collections.", cta: "See Autodesk", from: "from-indigo-50", to: "to-sky-100" },
] as const;

function PromoBanners() {
  return (
    <section aria-label="Featured brands" className="container-page py-6 lg:py-8">
      <TiltGroup>
      <ul className="grid gap-4 md:grid-cols-3">
        {BANNERS.map((banner) => (
          <li key={banner.href}>
            <Link
              href={banner.href}
              data-tilt
              className={`flex h-full min-h-[10rem] flex-col justify-between rounded-(--radius-lg) bg-gradient-to-br ${banner.from} ${banner.to} p-6 transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shop-blue-600`}
            >
              <span>
                <span className="text-label font-bold uppercase tracking-wide text-shop-blue-700">{banner.brand}</span>
                <span className="mt-1 block text-[1.2rem] font-bold leading-snug text-graphite-900">{banner.title}</span>
                <span className="mt-1 block text-[16px] text-ink-600">{banner.body}</span>
              </span>
              <span className="mt-4 inline-flex w-fit items-center rounded-(--radius-md) bg-shop-blue-700 px-4 py-2 text-[16px] font-semibold text-white">
                {banner.cta}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      </TiltGroup>
    </section>
  );
}

async function categoryPillsUncached() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: { slug: true, name: true },
    take: 14,
  });
}

const newestProducts = withRegionPrices(cached(newestProductsUncached, ["home-newest-products"], [tags.catalogue, tags.brands, tags.categories]));
const categoryPills = cached(categoryPillsUncached, ["home-category-pills"], [tags.categories, tags.catalogue]);

export async function ProductShelves() {
  const [popular, featured, newest, display, categories] = await Promise.all([
    getPopularProducts(24),
    getFeaturedProducts(24),
    newestProducts(24),
    getDisplayCurrency(),
    categoryPills(),
  ]);
  /* A product appears on one shelf only: the same tiles twice reads as padding. */
  const seen = new Set<string>();
  const fresh = (items: ProductListItem[]) => {
    const picked = items.filter((product) => !seen.has(product.id));
    picked.forEach((product) => seen.add(product.id));
    return picked;
  };
  const shelves = [
    { id: "shelf-popular", title: "Top trending software", items: fresh(software(popular, 12)) },
    { id: "shelf-featured", title: "Featured picks", items: fresh(software(featured, 24)).slice(0, 12) },
    { id: "shelf-new", title: "Freshly added", items: fresh(software(newest, 24)).slice(0, 12) },
  ].filter((shelf) => shelf.items.length >= 3);
  if (shelves.length === 0) return null;

  const ratings = await ratingsForProducts([...new Set(shelves.flatMap((shelf) => shelf.items.map((p) => p.id)))]);

  return (
    <div className="border-b border-line bg-surface-muted">
      {categories.length > 0 ? (
        <nav aria-label="Top selling software categories" className="container-page pt-6 lg:pt-8">
          <h2 className="mb-3 text-[1.35rem] font-bold text-graphite-900">Top selling software categories</h2>
          <ul className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categories.map((category) => (
              <li key={category.slug} className="shrink-0">
                <CategoryEntry
                  slug={category.slug}
                  className="inline-flex h-11 items-center rounded-full border border-line-strong bg-white px-5 text-[16px] font-medium text-graphite-900 shadow-sm hover:border-shop-blue-600 hover:text-shop-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shop-blue-600"
                >
                  {category.name}
                </CategoryEntry>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {shelves.map((shelf, index) => (
        <div key={shelf.id}>
        {index === 1 ? <PromoBanners /> : null}
        <Shelf
          id={shelf.id}
          title={shelf.title}
          action={
            <Link href="/products" className="hidden text-meta font-medium text-shop-blue-700 underline underline-offset-2 sm:inline">
              View all
            </Link>
          }
        >
          {shelf.items.map((product) => (
            <ProductTile key={product.id} product={product} display={display} rating={ratings.get(product.id) ?? null} />
          ))}
        </Shelf>
        </div>
      ))}
    </div>
  );
}

/**
 * A single shelf of product tiles for a given list of products — used on the
 * category pages, where the products are the ones the guide names. Ratings and
 * the display currency are read here so a page that uses it does not have to.
 */
export async function TileShelf({
  id,
  title,
  products,
  contained = true,
}: {
  id: string;
  title: string;
  products: ProductListItem[];
  contained?: boolean;
}) {
  const items = products.filter((product) => !isHardware(product) && product.variants.length > 0);
  if (items.length === 0) return null;
  const [display, ratings] = await Promise.all([getDisplayCurrency(), ratingsForProducts(items.map((product) => product.id))]);
  return (
    <Shelf id={id} title={title} contained={contained}>
      {items.map((product) => (
        <ProductTile key={product.id} product={product} display={display} rating={ratings.get(product.id) ?? null} />
      ))}
    </Shelf>
  );
}
