import { describe, expect, it } from "vitest";

import { productImageAlt } from "@/lib/catalogue/image-alt";

describe("productImageAlt", () => {
  it("names the brand, the product and what is sold", () => {
    expect(productImageAlt({ name: "AutoCAD 2026", brand: { name: "Autodesk" } })).toBe("Autodesk AutoCAD 2026 software licence");
  });

  it("does not repeat a brand the name already starts with", () => {
    expect(productImageAlt({ name: "Adobe Photoshop for Teams", brand: { name: "Adobe" } })).toBe("Adobe Photoshop for Teams software licence");
  });

  it("describes hardware as hardware, by form factor or by category", () => {
    expect(productImageAlt({ name: "Precision 3680 Tower", brand: { name: "Dell Technologies" }, formFactor: "DESKTOP_TOWER" as never })).toMatch(/business hardware$/);
    expect(productImageAlt({ name: "FortiGate 60F", brand: { name: "Fortinet" }, category: { slug: "networking" } })).toBe("Fortinet FortiGate 60F business hardware");
  });

  it("never returns an empty string", () => {
    expect(productImageAlt({ name: "Zoho Books" }).length).toBeGreaterThan(5);
  });
});
