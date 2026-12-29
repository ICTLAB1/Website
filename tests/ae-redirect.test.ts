import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { hreflangFor } from "@/lib/hreflang";
import { UAE_ORIGIN, uaeAddressForAePath } from "@/lib/region";

describe("old /ae addresses on the Indian site", () => {
  it("go to the matching page on techzoid.ae", () => {
    expect(uaeAddressForAePath("/ae")).toBe(UAE_ORIGIN);
    expect(uaeAddressForAePath("/ae/")).toBe(UAE_ORIGIN);
    expect(uaeAddressForAePath("/ae/microsoft-365")).toBe(`${UAE_ORIGIN}/microsoft-365`);
    expect(uaeAddressForAePath("/ae/autodesk")).toBe(`${UAE_ORIGIN}/autodesk`);
    expect(uaeAddressForAePath("/ae/adobe")).toBe(`${UAE_ORIGIN}/adobe`);
    expect(uaeAddressForAePath("/ae/autocad")).toBe(`${UAE_ORIGIN}/autocad`);
    expect(uaeAddressForAePath("/ae/adobe-creative-cloud-teams")).toBe(`${UAE_ORIGIN}/adobe-creative-cloud-teams`);
  });

  it("go to the UAE home page when there is no matching page", () => {
    expect(uaeAddressForAePath("/ae/no-such-page")).toBe(UAE_ORIGIN);
    expect(uaeAddressForAePath("/ae/products/x/y")).toBe(UAE_ORIGIN);
  });

  it("leave every other address alone, /global and look-alikes included", () => {
    for (const path of ["/", "/global", "/global/office-ltsc-2024", "/aec-collection", "/aero", "/products/aec-collection"]) {
      expect(uaeAddressForAePath(path), path).toBeNull();
    }
  });

  it("is a permanent redirect made on the Indian host only, and the sitemap no longer lists /ae there", () => {
    const proxy = readFileSync("src/proxy.ts", "utf8");
    expect(proxy).toMatch(/if \(region !== "AE"\) \{\s+const uaeAddress = uaeAddressForAePath\(pathname\);\s+if \(uaeAddress\) return NextResponse\.redirect\(uaeAddress, 301\);/);
    expect(readFileSync("src/app/sitemap.ts", "utf8")).toMatch(/region !== "AE" && \(path === "\/ae" \|\| path\.startsWith\("\/ae\/"\)\)\) return;/);
  });

  it("leaves every en-AE alternate pointing at techzoid.ae", () => {
    for (const path of ["/", "/microsoft-365", "/products/autocad", "/blog/revit-vs-autocad"]) {
      const alternate = hreflangFor(path)?.["en-AE"];
      if (alternate) expect(alternate.startsWith(`${UAE_ORIGIN}`), path).toBe(true);
    }
  });
});
