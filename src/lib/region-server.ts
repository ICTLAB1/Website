import "server-only";
import { cache } from "react";
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";
import { headers } from "next/headers";

import { appUrl } from "@/lib/env";
import { regionForHost, UAE_CONTACT, UAE_ORIGIN, type Region } from "@/lib/region";

/**
 * The region of the request being served, read from the host header.
 *
 * Outside a request (a scheduled job, a build) there is no host to read, and the answer is India: the
 * default must be the site that already exists, never the new one.
 */
export const getRegion = cache(async (): Promise<Region> => {
  try {
    return regionForHost((await headers()).get("host"));
  } catch {
    return "IN";
  }
});

export async function isUae(): Promise<boolean> {
  return (await getRegion()) === "AE";
}

/** This request's own origin: the Indian site's configured origin, or the UAE site's. */
export async function siteOrigin(): Promise<string> {
  return (await getRegion()) === "AE" ? UAE_ORIGIN : appUrl();
}

/** An absolute URL on this request's own site. */
export async function absoluteUrlHere(path: string): Promise<string> {
  const base = await siteOrigin();
  if (!path || path === "/") return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/*
 * The region for code that cannot await.
 *
 * Many small functions on a page (is this product quoted or priced, does this price carry GST) are
 * synchronous and are called from dozens of places. The root layout reads the host once per request and
 * records it here, in React's per-request cache, before any page below it renders; those functions read
 * it back. React renders a layout before the page inside it, so the value is always set by the time it
 * is read. Where it was not set (a route handler, a job) it is India, as above.
 */
const holder = cache(() => ({ region: "IN" as Region }));

export function setRegionForRender(region: Region): void {
  holder().region = region;
}

export function regionForRender(): Region {
  /*
   * Read the host straight from the request being rendered. Next renders a page in parallel with its layout,
   * so a value the layout records can arrive after the page has already asked for it; the request's own
   * headers are there from the first moment. This is Next's internal store (the one `headers()` reads),
   * pinned with the framework version; anything unexpected falls back to the layout's record, then to India.
   */
  try {
    const store = workUnitAsyncStorage.getStore();
    if (store && store.type === "request") return regionForHost(store.headers.get("host"));
  } catch {
    // Fall through to the recorded value.
  }
  return holder().region;
}

/** The label the CRM shows as the source of an enquiry from the UAE site; undefined on the Indian site. */
export async function crmSite(): Promise<string | undefined> {
  return (await getRegion()) === "AE" ? UAE_CONTACT.crmSource : undefined;
}

/** One thing for the Indian site and another for the UAE site. */
export async function byRegion<T>(india: T, uae: T): Promise<T> {
  return (await getRegion()) === "AE" ? uae : india;
}
