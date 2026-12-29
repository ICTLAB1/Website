import { describe, expect, it } from "vitest";

import { appUrl } from "@/lib/env";
import { hreflangFor, indiaOnlyHreflang } from "@/lib/hreflang";
import { buildMetadata } from "@/lib/seo";

const INDIA = appUrl();

describe("hreflang of the India-only pages", () => {
  it("names itself as en-IN and x-default, and nothing else", () => {
    for (const path of ["/price-list", "/blog/autocad-subscription-price-in-india", "/brands/hp", "/gem-software-supplier", "/microsoft-partner-delhi"]) {
      expect(indiaOnlyHreflang(path), path).toEqual({ "en-IN": `${INDIA}${path}`, "x-default": `${INDIA}${path}` });
    }
  });

  it("also covers the pages whose UAE copy stays out of the index", () => {
    for (const path of ["/adobe", "/autocad", "/autodesk"]) expect(indiaOnlyHreflang(path)?.["en-IN"]).toBe(`${INDIA}${path}`);
  });

  it("leaves the pages that already have a pair, the old UAE copy and the /global pages alone", () => {
    expect(indiaOnlyHreflang("/products/autocad")).toBeUndefined();
    expect(indiaOnlyHreflang("/")).toBeUndefined();
    for (const path of ["/ae", "/ae/microsoft-365", "/global", "/global/office-ltsc-2024"]) expect(indiaOnlyHreflang(path), path).toBeUndefined();
  });

  it("never overlaps with a page that has a UAE twin", () => {
    for (const path of ["/price-list", "/blog/best-cad-software-india", "/adobe"]) expect(hreflangFor(path)).toBeUndefined();
    expect(hreflangFor("/products/autocad")?.["en-AE"]).toBeDefined();
  });

  it("is what an India-only page's metadata carries when the page names no languages", () => {
    const meta = buildMetadata({ title: "Software Price List India", description: "Every product with its price in rupees.", path: "/price-list" });
    expect(meta.alternates?.languages).toEqual({ "en-IN": `${INDIA}/price-list`, "x-default": `${INDIA}/price-list` });
  });

  it("does not add languages to a page kept out of the index", () => {
    const meta = buildMetadata({ title: "Private", description: "Private page.", path: "/price-list", noIndex: true });
    expect(meta.alternates?.languages).toBeUndefined();
  });
});
