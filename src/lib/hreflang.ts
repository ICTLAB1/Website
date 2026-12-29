import { appUrl } from "@/lib/env";
import { isIndiaOnlyPath, UAE_ORIGIN } from "@/lib/region";
import { UAE_ONLY_LEGAL_PATHS } from "@/lib/content/uae-legal";

/**
 * hreflang for the two sites: en-IN is techzoidtechnologies.com, en-AE is techzoid.ae, and x-default
 * is the Indian site.
 *
 * A page is paired only if it exists on both sites. The Indian-only pages (GST, GeM, the Delhi-area
 * pages, the rupee price lists, India-titled posts) have no UAE twin and declare nothing.
 *
 * Values are absolute URLs: the two sites are on different origins.
 */
/**
 * The UAE pages that ask search engines not to index them (see `lib/content/uae`): nothing may name them
 * as an alternate, so the matching Indian pages declare no UAE twin either.
 */
export const UAE_NOINDEX_TWINS = new Set(["/autodesk", "/adobe", "/autocad", "/adobe-creative-cloud-teams"]);

function normalise(path: string): string {
  const bare = (path.split("?")[0] ?? "") || "/";
  return bare.length > 1 ? bare.replace(/\/+$/, "") : bare;
}

/**
 * The page's own address on the UAE site. The UAE copy lives under `/ae` in the code, and is served at
 * the matching address without the prefix on techzoid.ae.
 */
export function uaePathFor(path: string): string {
  const normal = normalise(path);
  if (normal === "/ae") return "/";
  if (normal.startsWith("/ae/")) return normal.slice(3);
  return normal;
}

/** The `languages` map for a page that exists on both sites, or undefined for a page that does not. */
export function hreflangFor(path: string): Record<string, string> | undefined {
  const normal = normalise(path);
  const india = appUrl();
  const join = (origin: string, p: string) => (p === "/" ? origin : `${origin}${p}`);

  /*
   * The old home of the UAE copy, /ae on the Indian site, keeps its own address and says nothing about
   * languages: its content is now served at techzoid.ae, which is what the Indian page declares as its
   * en-AE alternate.
   */
  if (normal === "/ae" || normal.startsWith("/ae/") || isIndiaOnlyPath(normal) || UAE_NOINDEX_TWINS.has(normal) || (UAE_ONLY_LEGAL_PATHS as readonly string[]).includes(normal)) {
    return undefined;
  }

  return {
    "en-IN": join(india, normal),
    "en-AE": join(UAE_ORIGIN, normal),
    "x-default": join(india, normal),
  };
}

/**
 * The hreflang of an Indian page that has no UAE twin: it names itself, as en-IN and as x-default.
 *
 * A page with no pair still says which audience it is for, so Google does not have to guess. This covers the pages that
 * are India-only (GST, GeM, the Delhi-area pages, the rupee price lists, India-titled guides) and the pages whose UAE copy
 * stays out of the index. It does not cover the old UAE copy under /ae (served at techzoid.ae, which names it), the
 * /global pages for buyers outside India (they are not Indian-English pages), or the legal pages that exist only on the
 * UAE site.
 */
export function indiaOnlyHreflang(path: string): Record<string, string> | undefined {
  const normal = normalise(path);
  if (normal === "/ae" || normal.startsWith("/ae/") || normal === "/global" || normal.startsWith("/global/")) return undefined;
  if ((UAE_ONLY_LEGAL_PATHS as readonly string[]).includes(normal)) return undefined;
  if (!isIndiaOnlyPath(normal) && !UAE_NOINDEX_TWINS.has(normal)) return undefined;
  const own = normal === "/" ? appUrl() : `${appUrl()}${normal}`;
  return { "en-IN": own, "x-default": own };
}
