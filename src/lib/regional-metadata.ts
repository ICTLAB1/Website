import "server-only";
import type { Metadata } from "next";

import { appUrl } from "@/lib/env";
import { UAE_NOINDEX_TWINS, hreflangFor, uaePathFor } from "@/lib/hreflang";
import { getRegion } from "@/lib/region-server";
import { UAE_ORIGIN } from "@/lib/region";
import { uaeKeywords, uaeText } from "@/lib/uae-wording";

/**
 * A page's metadata as it should read on the site being served.
 *
 * Every page builds its metadata for the Indian site, because that is what it has always done. On the
 * Indian host this returns it untouched, byte for byte. On the UAE host it re-points the canonical,
 * Open Graph and hreflang URLs at techzoid.ae, swaps India wording in the title, description and keywords
 * for UAE wording, and says en_AE.
 *
 * The UAE copy under `/ae` is served at the same path without the prefix on techzoid.ae, so its
 * canonical is the unprefixed address. It was written for the UAE, so its words are left alone.
 */
export async function regionalMetadata(meta: Metadata): Promise<Metadata> {
  if ((await getRegion()) !== "AE") return meta;

  const india = appUrl();
  const canonical = typeof meta.alternates?.canonical === "string" ? meta.alternates.canonical : null;
  const indiaPath = canonical ? new URL(canonical).pathname || "/" : null;
  const authoredForUae = indiaPath === "/ae" || Boolean(indiaPath?.startsWith("/ae/"));
  const path = indiaPath ? uaePathFor(indiaPath) : null;

  const origin = (value: string): string => {
    if (!value.startsWith(india)) return value;
    const rest = value.slice(india.length);
    // The canonical address is the one place a /ae path becomes the unprefixed one.
    if (rest === "/ae" || rest.startsWith("/ae/")) return `${UAE_ORIGIN}${rest.slice(3)}`;
    return `${UAE_ORIGIN}${rest}`;
  };
  const swap = <T,>(value: T): T => {
    if (typeof value === "string") return origin(value) as unknown as T;
    if (Array.isArray(value)) return value.map(swap) as unknown as T;
    if (value && typeof value === "object" && !(value instanceof URL)) {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, swap(v)])) as T;
    }
    return value;
  };
  const words = (value: unknown): unknown => {
    if (authoredForUae) return value;
    if (typeof value === "string") return uaeText(value);
    if (value && typeof value === "object" && "absolute" in value && typeof (value as { absolute: unknown }).absolute === "string") {
      return { ...(value as object), absolute: uaeText((value as { absolute: string }).absolute) };
    }
    return value;
  };

  const out = swap(meta) as Metadata;
  if (path) {
    const pair = hreflangFor(path === "/" ? "/" : path);
    out.alternates = {
      ...out.alternates,
      canonical: path === "/" ? UAE_ORIGIN : `${UAE_ORIGIN}${path}`,
      // The UAE copy under /ae declares no languages on the Indian site (it is not served there as a pair), so it is given its pair here.
      ...((meta.alternates?.languages || authoredForUae) && pair ? { languages: pair } : {}),
    };
    if (!pair) delete (out.alternates as { languages?: unknown }).languages;
  }

  // On the Indian site these are thin twins of /adobe, /autodesk and the like and stay out of the index. On the
  // UAE site they are the real landing pages, listed in its sitemap, so they are indexed.
  if (path && UAE_NOINDEX_TWINS.has(path) && path !== "/adobe-creative-cloud-teams") {
    out.robots = {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    };
  }

  out.title = words(out.title) as Metadata["title"];
  if (typeof out.description === "string") out.description = words(out.description) as string;
  if (out.keywords && !authoredForUae) {
    const list = Array.isArray(out.keywords) ? out.keywords : typeof out.keywords === "string" ? [out.keywords] : [];
    out.keywords = uaeKeywords(list);
  }
  if (out.openGraph) {
    const og = out.openGraph as Record<string, unknown>;
    og.title = words(og.title);
    og.description = words(og.description);
    og.locale = "en_AE";
  }
  if (out.twitter) {
    const tw = out.twitter as Record<string, unknown>;
    tw.title = words(tw.title);
    tw.description = words(tw.description);
  }
  return out;
}
