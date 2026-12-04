import Link from "next/link";

import { ProductTile } from "@/components/marketing/product-tile";
import { Shelf } from "@/components/marketing/shelf";
import { isHardware } from "@/lib/catalogue/hardware";
import { getDisplayCurrency } from "@/lib/display-currency";
import { prisma } from "@/lib/db";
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
async function newestProducts(limit: number): Promise<ProductListItem[]> {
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

export async function ProductShelves() {
  const [popular, featured, newest, display] = await Promise.all([
    getPopularProducts(24),
    getFeaturedProducts(24),
    newestProducts(24),
    getDisplayCurrency(),
  ]);
  const shelves = [
    { id: "shelf-popular", title: "Top selling software", items: software(popular, 12) },
    { id: "shelf-featured", title: "Featured picks", items: software(featured, 12) },
    { id: "shelf-new", title: "Freshly added", items: software(newest, 12) },
  ].filter((shelf) => shelf.items.length >= 3);
  if (shelves.length === 0) return null;

  const ratings = await ratingsForProducts([...new Set(shelves.flatMap((shelf) => shelf.items.map((p) => p.id)))]);

  return (
    <div className="border-b border-line bg-surface-muted">
      {shelves.map((shelf) => (
        <Shelf
          key={shelf.id}
          id={shelf.id}
          title={shelf.title}
          action={
            <Link href="/products" className="hidden text-meta font-medium text-accent-700 underline underline-offset-2 sm:inline">
              View all
            </Link>
          }
        >
          {shelf.items.map((product) => (
            <ProductTile key={product.id} product={product} display={display} rating={ratings.get(product.id) ?? null} />
          ))}
        </Shelf>
      ))}
    </div>
  );
}
