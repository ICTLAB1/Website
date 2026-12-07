import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { safeBrandLogo } from "@/lib/brand-logo";

const SUPPLIED = ["corel", "hpe", "sophos", "sonicwall", "seqrite", "google-workspace"];

describe("logos supplied by the business", () => {
  it.each(SUPPLIED)("%s has a logo file that the site will load", (name) => {
    const path = `/brands/${name}.png`;
    expect(existsSync(new URL(`../public${path}`, import.meta.url))).toBe(true);
    expect(safeBrandLogo(path)).toBe(path);
  });
});
