import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BrandLogoFrame } from "@/components/catalogue/brand-logo-frame";

describe("BrandLogoFrame, the stopgap product tile", () => {
  it("shows the vendor logo with the product name, and says both in the alt text", () => {
    const html = renderToStaticMarkup(<BrandLogoFrame brandName="Cisco" logoUrl="/brands/cisco.svg" productName="Cisco 6000 Series Switches" />);
    expect(html).toContain('src="/brands/cisco.svg"');
    expect(html).toContain('alt="Cisco 6000 Series Switches - Cisco logo"');
    expect(html).toContain("Cisco 6000 Series Switches</p>");
  });

  it("hides the printed name from screen readers when the logo's alt already says it", () => {
    const html = renderToStaticMarkup(<BrandLogoFrame brandName="Cisco" logoUrl="/brands/cisco.svg" productName="Cisco 6000 Series Switches" />);
    expect(html).toMatch(/<p aria-hidden="true"[^>]*>Cisco 6000 Series Switches<\/p>/);
  });

  it("falls back to the brand name as text, readable, when the brand has no logo on file", () => {
    const html = renderToStaticMarkup(<BrandLogoFrame brandName="Sophos" logoUrl={null} productName="Sophos SD-RED Remote Ethernet Devices" />);
    expect(html).not.toContain("<img");
    expect(html).toContain("Sophos</span>");
    expect(html).not.toContain('aria-hidden="true"');
    expect(html).toContain("Sophos SD-RED Remote Ethernet Devices");
  });

  it("refuses an unsafe logo address and shows the wordmark instead", () => {
    const html = renderToStaticMarkup(<BrandLogoFrame brandName="Acme" logoUrl="https://evil.example/logo.png" productName="Acme Widget" />);
    expect(html).not.toContain("evil.example");
  });

  it("keeps the old bare-logo behaviour for a caller that gives no product name", () => {
    const html = renderToStaticMarkup(<BrandLogoFrame brandName="Dell" logoUrl="/brands/dell.svg" />);
    expect(html).toContain('alt="Dell logo"');
    expect(html).not.toContain("<p");
  });
});
