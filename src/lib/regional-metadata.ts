import "server-only";
import type { Metadata } from "next";

import { appUrl } from "@/lib/env";
import { UAE_NOINDEX_TWINS, hreflangFor, uaePathFor } from "@/lib/hreflang";
import { UAE_ONLY_LEGAL_PATHS } from "@/lib/content/uae-legal";
import { getRegion } from "@/lib/region-server";
import { UAE_ORIGIN } from "@/lib/region";
import { SITE_SUFFIX, nameFromPath, uaeDescription, uaeTitle } from "@/lib/uae-meta";
import { uaeKeywords } from "@/lib/uae-wording";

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
  const out = swap(meta) as Metadata;
  if (path) {
    const pair = hreflangFor(path === "/" ? "/" : path);
    out.alternates = {
      ...out.alternates,
      canonical: path === "/" ? UAE_ORIGIN : `${UAE_ORIGIN}${path}`,
      // The UAE copy under /ae declares no languages on the Indian site (it is not served there as a pair), so it is given its pair here.
      ...((meta.alternates?.languages || authoredForUae) && pair ? { languages: pair } : {}),
    };
    if (!pair) {
      delete (out.alternates as { languages?: unknown }).languages;
      // A page that exists only here (the six UAE legal pages) or whose Indian twin stays out of the index (/adobe,
      // /autocad, /autodesk) has no pair to name, so it names itself: en-AE, at its own address.
      if (UAE_NOINDEX_TWINS.has(path) || (UAE_ONLY_LEGAL_PATHS as readonly string[]).includes(path)) {
        out.alternates = { ...out.alternates, languages: { "en-AE": `${UAE_ORIGIN}${path}` } };
      }
    }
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

  // Title and description are rebuilt from the page's own words, fitted to what a result can show.
  const rawTitle = typeof out.title === "string" ? out.title : out.title && typeof out.title === "object" && "absolute" in out.title ? String((out.title as { absolute: string }).absolute) : "";
  const absolute = typeof out.title !== "string";
  const fittedTitle = rawTitle ? uaeTitle(rawTitle, { path: path ?? undefined, absolute, authored: authoredForUae }) : "";
  if (rawTitle) out.title = absolute ? { ...(out.title as object), absolute: fittedTitle } as Metadata["title"] : fittedTitle;
  const fullTitle = fittedTitle ? (absolute ? fittedTitle : `${fittedTitle}${SITE_SUFFIX}`) : "";
  if (typeof out.description === "string") {
    out.description = uaeDescription(out.description, { title: fittedTitle || nameFromPath(path ?? ""), path: path ?? "", authored: authoredForUae });
  }
  if (out.keywords && !authoredForUae) {
    const list = Array.isArray(out.keywords) ? out.keywords : typeof out.keywords === "string" ? [out.keywords] : [];
    out.keywords = uaeKeywords(list);
  }
  if (out.openGraph) {
    const og = out.openGraph as Record<string, unknown>;
    if (fullTitle) og.title = fullTitle;
    if (typeof out.description === "string") og.description = out.description;
    og.locale = "en_AE";
  }
  if (out.twitter) {
    const tw = out.twitter as Record<string, unknown>;
    if (fullTitle) tw.title = fullTitle;
    if (typeof out.description === "string") tw.description = out.description;
  }
  return out;
}
