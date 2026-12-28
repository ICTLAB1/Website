import { describe, expect, it } from "vitest";

import { isHardwareProduct, withoutHardware } from "@/lib/catalogue/uae-hardware";
import { isIndiaOnlyPath, uaeLinkable } from "@/lib/region";

describe("hardware is not sold on the UAE site", () => {
  it("recognises hardware by form factor or by category", () => {
    expect(isHardwareProduct({ formFactor: "LAPTOP", category: { slug: "x" } })).toBe(true);
    expect(isHardwareProduct({ formFactor: null, category: { slug: "networking" } })).toBe(true);
    expect(isHardwareProduct({ formFactor: null, category: { slug: "servers" } })).toBe(true);
    expect(isHardwareProduct({ formFactor: null, category: { slug: "infrastructure-hardware" } })).toBe(true);
    expect(isHardwareProduct({ formFactor: null, category: { slug: "microsoft-365-plans" } })).toBe(false);
    expect(isHardwareProduct(null)).toBe(false);
  });

  it("filters a list", () => {
    const rows = [
      { slug: "a", formFactor: null, category: { slug: "desktop-os" } },
      { slug: "b", formFactor: "RACK_SERVER", category: { slug: "servers" } },
    ];
    expect(withoutHardware(rows).map((row) => row.slug)).toEqual(["a"]);
  });

  it("answers 404 for the hardware pages and hardware-only brand pages", () => {
    for (const path of ["/hardware", "/hardware?family=servers", "/business-laptops", "/enterprise-it-hardware", "/firewall-security", "/data-centre-solutions", "/brands/dell", "/brands/cisco", "/brands/hp"]) {
      expect(isIndiaOnlyPath(path), path).toBe(true);
    }
    for (const path of ["/brands/microsoft", "/brands/adobe", "/products", "/services/managed-firewall-services"]) {
      expect(isIndiaOnlyPath(path), path).toBe(false);
    }
  });

  it("does not link to hardware, including catalogue links that ask for it", () => {
    expect(uaeLinkable("/hardware?family=laptops")).toBe(false);
    expect(uaeLinkable("/products?category=servers")).toBe(false);
    expect(uaeLinkable("/products?category=networking&page=2")).toBe(false);
    expect(uaeLinkable("/products?kind=hardware")).toBe(false);
    expect(uaeLinkable("/products?category=desktop-os")).toBe(true);
    expect(uaeLinkable("/products")).toBe(true);
  });
});

import { uaeText } from "@/lib/uae-wording";

describe("hardware wording on the UAE site", () => {
  it("tidies the phrases and drops what is left", () => {
    expect(uaeText("Software and IT hardware, browsed by what it does rather than who makes it.", { closer: false })).toBe("Software, browsed by what it does rather than who makes it.");
    expect(uaeText("Consolidated software licensing, commercial hardware procurement, cloud subscriptions and IT services for growing firms.", { closer: false })).not.toMatch(/hardware/i);
    expect(uaeText("Business laptops & desktops", { closer: false })).toBe("");
    expect(uaeText("Commercial computers from HP, Lenovo and Acer. Microsoft 365 is licensed per user.", { closer: false })).toMatch(/Microsoft 365/);
  });
  it("leaves software that mentions servers or desktops alone", () => {
    expect(uaeText("Windows Server 2025 is licensed per core. Office desktop apps are included.", { closer: false })).toBe("Windows Server 2025 is licensed per core. Office desktop apps are included.");
  });
});
