import { describe, expect, it } from "vitest";
import { ADOBE_2026_09_ROWS } from "../prisma/content-migrations/data/adobe-2026-09-rows";
import { productName, productSlug } from "../prisma/content-migrations/2026-12-adobe-channel-pricelist";

describe("Adobe channel price list (6 September 2026)", () => {
  it("has one price per quantity level, every price positive, every part number unique", () => {
    const parts = new Set<string>();
    for (const [family, levels] of ADOBE_2026_09_ROWS) {
      expect(levels.map((l) => l[0]), family).toEqual([1, 2, 3, 4, 12, 13, 14]);
      for (const [, part, rupees] of levels) {
        expect(rupees, `${family} ${part}`).toBeGreaterThan(0);
        expect(parts.has(part), part).toBe(false);
        parts.add(part);
      }
    }
  });
  it("names products without doubling the brand and gives unique slugs", () => {
    const slugs = new Set<string>();
    for (const [family] of ADOBE_2026_09_ROWS) {
      expect(productName(family)).not.toMatch(/^Adobe Adobe/);
      const slug = productSlug(family);
      expect(slugs.has(slug), slug).toBe(false);
      slugs.add(slug);
    }
    expect(productName("Photoshop for teams")).toBe("Adobe Photoshop for Teams");
    expect(productName("Adobe Express for enterprise")).toBe("Adobe Express for Enterprise");
    expect(productSlug("Photoshop - Edition 4 for enterprise")).toBe("adobe-photoshop-edition-4-enterprise");
  });
});
