/**
 * The intrinsic size of each supplied badge file, so the browser knows the aspect ratio before the image
 * arrives (Lighthouse "unsized images"). Rendered size is still set by the class; a badge that is not in
 * this list simply carries no size, as before.
 */
const BADGE_SIZES: Record<string, { width: number; height: number }> = {
  "/badges/microsoft-solutions-partner.png": { width: 576, height: 160 },
  "/badges/adobe-certified-reseller.png": { width: 370, height: 160 },
  "/badges/hp-business-partner.png": { width: 358, height: 160 },
  "/badges/microsoft-solutions-partner-sm.webp": { width: 288, height: 80 },
  "/badges/adobe-certified-reseller-sm.webp": { width: 185, height: 80 },
};

/**
 * The same two badges, resized to twice the height they are shown at and re-encoded as WebP (43 KB down to 11 KB),
 * for the UAE site's trust bar. The Indian site keeps the original files.
 */
const SMALL_BADGES: Record<string, string> = {
  "/badges/microsoft-solutions-partner.png": "/badges/microsoft-solutions-partner-sm.webp",
  "/badges/adobe-certified-reseller.png": "/badges/adobe-certified-reseller-sm.webp",
};

export function smallBadge(path: string): string {
  return SMALL_BADGES[path] ?? path;
}

export function badgeSize(path: string | null | undefined): { width?: number; height?: number } {
  return (path && BADGE_SIZES[path]) || {};
}
