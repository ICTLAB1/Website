/**
 * The schema.org availability a product page declares.
 *
 * A software licence is delivered digitally against a purchase order, so it is supplied on request and never
 * "pre-order" (which tells a search engine the product has not been released yet). Only a product marked discontinued is
 * not supplyable. Hardware keeps what the catalogue records: in stock, or "pre-order" where it is made to order or quoted on request.
 */
export type SchemaAvailability = "https://schema.org/InStock" | "https://schema.org/Discontinued" | "https://schema.org/PreOrder";

export function schemaAvailabilityFor(product: { availability: string }, hardware: boolean): SchemaAvailability {
  if (product.availability === "DISCONTINUED") return "https://schema.org/Discontinued";
  if (product.availability === "IN_STOCK") return "https://schema.org/InStock";
  return hardware ? "https://schema.org/PreOrder" : "https://schema.org/InStock";
}
