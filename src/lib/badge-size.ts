/**
 * The intrinsic size of each supplied badge file, so the browser knows the aspect ratio before the image
 * arrives (Lighthouse "unsized images"). Rendered size is still set by the class; a badge that is not in
 * this list simply carries no size, as before.
 */
const BADGE_SIZES: Record<string, { width: number; height: number }> = {
  "/badges/microsoft-solutions-partner.png": { width: 576, height: 160 },
  "/badges/adobe-certified-reseller.png": { width: 370, height: 160 },
  "/badges/hp-business-partner.png": { width: 358, height: 160 },
};

export function badgeSize(path: string | null | undefined): { width?: number; height?: number } {
  return (path && BADGE_SIZES[path]) || {};
}
