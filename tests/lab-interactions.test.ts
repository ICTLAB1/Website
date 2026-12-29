import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { isIndiaToolPath } from "@/lib/region";

describe("the private interaction demo page", () => {
  it("is kept off the UAE site, out of robots.txt's allowed paths and out of search", () => {
    expect(isIndiaToolPath("/lab/interactions")).toBe(true);
    expect(readFileSync("src/app/robots.ts", "utf8")).toContain('"/lab/"');
    expect(readFileSync("src/app/lab/interactions/page.tsx", "utf8")).toMatch(/robots: \{ index: false, follow: false \}/);
  });

  it("switches its movement off for people who ask for reduced motion", () => {
    const source = readFileSync("src/app/lab/interactions/interactions.tsx", "utf8");
    expect(source).toContain("prefers-reduced-motion");
    expect(source).toContain("usePrefersReducedMotion");
  });
});
