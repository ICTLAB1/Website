import { describe, expect, it } from "vitest";

import { SHORT_TITLES } from "@/lib/content/short-titles";
import { fitTitle } from "@/lib/seo-copy";

describe("titles keep the site name", () => {
  it.each(Object.entries(SHORT_TITLES))("%s", (_path, core) => {
    const out = fitTitle(core);
    expect(out.endsWith("| TechZoid")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(60);
  });

  it("drops a trailing 'Price in India' or category label before it drops the site name", () => {
    expect(fitTitle("Cisco Catalyst 9300 Series Switches Price in India")).toBe("Cisco Catalyst 9300 Series Switches | TechZoid");
    expect(fitTitle("Sophos AP6 Series Access Points (Wi-Fi 6/6E) Price in India")).toBe("Sophos AP6 Series Access Points (Wi-Fi 6/6E) | TechZoid");
    expect(fitTitle("HP Pro 400 G9 Small Form Factor — Commercial desktop")).toBe("HP Pro 400 G9 Small Form Factor | TechZoid");
  });
});
