import { describe, expect, it } from "vitest";

import { schemaAvailabilityFor } from "@/lib/catalogue/schema-availability";
import { safeProductImage } from "@/lib/product-image";

describe("product markup", () => {
  it("never calls a software licence pre-order", () => {
    expect(schemaAvailabilityFor({ availability: "ON_REQUEST" }, false)).toBe("https://schema.org/InStock");
    expect(schemaAvailabilityFor({ availability: "MADE_TO_ORDER" }, false)).toBe("https://schema.org/InStock");
    expect(schemaAvailabilityFor({ availability: "IN_STOCK" }, false)).toBe("https://schema.org/InStock");
  });
  it("keeps pre-order for hardware made to order or quoted on request, and discontinued for withdrawn products", () => {
    expect(schemaAvailabilityFor({ availability: "ON_REQUEST" }, true)).toBe("https://schema.org/PreOrder");
    expect(schemaAvailabilityFor({ availability: "IN_STOCK" }, true)).toBe("https://schema.org/InStock");
    expect(schemaAvailabilityFor({ availability: "DISCONTINUED" }, false)).toBe("https://schema.org/Discontinued");
  });
  it("accepts the catalogue tiles as a product image", () => {
    expect(safeProductImage("/products/tiles/autocad.webp")).toBe("/products/tiles/autocad.webp");
    expect(safeProductImage("/products/tiles/../x.png")).toBeNull();
    expect(safeProductImage("https://example.com/a.png")).toBeNull();
  });
});
