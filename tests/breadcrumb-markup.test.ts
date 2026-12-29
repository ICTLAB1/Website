import { describe, expect, it } from "vitest";

import { structuredCrumbs } from "@/components/ui/breadcrumb";

describe("breadcrumb structured data", () => {
  it("leaves out a middle crumb that has no page, and keeps the last one", () => {
    const items = [
      { label: "Home", href: "/" },
      { label: "Products", href: "/products" },
      { label: "Operating Systems" },
      { label: "Desktop OS" },
      { label: "Microsoft", href: "/microsoft" },
      { label: "Windows 11 Pro Upgrade" },
    ];
    expect(structuredCrumbs(items).map((item) => item.label)).toEqual(["Home", "Products", "Microsoft", "Windows 11 Pro Upgrade"]);
  });

  it("changes nothing when every crumb before the last has a page", () => {
    const items = [{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: "AutoCAD" }];
    expect(structuredCrumbs(items)).toEqual(items);
  });
});
