import { isHardware, isHardwareCategory } from "@/lib/catalogue/hardware";

/**
 * The alternative text for a product's tile image, built from the product's own data so it follows a
 * rename and is never typed into a component: the brand and product name, then one short descriptor of
 * what is sold ("Autodesk AutoCAD software licence", "Dell Precision Workstation business hardware").
 *
 * The brand is added only when the name does not already start with it. A purely decorative image
 * does not use this: it gets `alt=""`.
 */
export function productImageAlt(product: {
  name: string;
  brand?: { name: string } | null;
  formFactor?: Parameters<typeof isHardware>[0]["formFactor"];
  category?: { slug: string } | null;
}): string {
  const brand = product.brand?.name?.trim() ?? "";
  const name = product.name.trim();
  const label = brand && !name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${name}` : name;
  const hardware = isHardware(product) || isHardwareCategory(product.category?.slug);
  return `${label} ${hardware ? "business hardware" : "software licence"}`;
}
