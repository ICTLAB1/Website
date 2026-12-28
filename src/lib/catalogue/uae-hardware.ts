import type { Prisma } from "@prisma/client";

/**
 * Hardware is not sold on the UAE site.
 *
 * "Hardware" is the Infrastructure & Hardware category and its children (networking, servers, storage,
 * workstations), plus anything that carries a form factor (laptops, desktops, rack and tower servers). Both
 * tests are used because the first can be rearranged from the admin panel and the second is a property of the
 * product itself.
 */
export const UAE_HARDWARE_CATEGORY_SLUGS = ["infrastructure-hardware", "networking", "servers", "storage", "workstations"] as const;

/**
 * Manufacturers whose business is hardware: computers, peripherals, servers, storage, networking and firewall
 * appliances. Their brand pages do not exist on the UAE site, and they are not listed as brands we can source.
 */
export const UAE_HARDWARE_BRAND_SLUGS = [
  "acer", "asus", "brother", "canon", "epson", "hp", "jabra", "lenovo", "logitech", "samsung",
  "amd", "apc", "cisco", "dell", "hpe", "intel", "netgear", "nvidia", "seagate", "synology", "tp-link", "western-digital",
  "fortinet", "sonicwall", "sophos", "watchguard",
] as const;

/** Prisma `where` for "this product is not hardware". */
export const NOT_HARDWARE: Prisma.ProductWhereInput = {
  formFactor: null,
  category: { slug: { notIn: [...UAE_HARDWARE_CATEGORY_SLUGS] } },
};

type MaybeProduct = { formFactor?: string | null; category?: { slug?: string | null } | null } | null | undefined;

export function isHardwareProduct(product: MaybeProduct): boolean {
  if (!product) return false;
  if (product.formFactor) return true;
  const slug = product.category?.slug;
  return Boolean(slug) && (UAE_HARDWARE_CATEGORY_SLUGS as readonly string[]).includes(slug as string);
}

export function withoutHardware<T extends MaybeProduct>(products: T[]): T[] {
  return products.filter((product) => !isHardwareProduct(product));
}
