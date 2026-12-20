import { describe, expect, it } from "vitest";
import { E3_EDITS } from "../prisma/content-migrations/2026-12-keywords-e3-pages";

describe("keywords E3 page edits", () => {
  it.each(E3_EDITS.map((edit) => [edit.slug, edit] as const))("%s: title and description follow the rules", (_slug, edit) => {
    expect(edit.title!.length).toBeLessThanOrEqual(60);
    expect(edit.title!.endsWith("| TechZoid")).toBe(true);
    expect(edit.description!.length).toBeGreaterThanOrEqual(140);
    expect(edit.description!.length).toBeLessThanOrEqual(155);
    expect(edit.description).toContain("GST invoice");
    expect(edit.description).not.toMatch(/₹|\d,\d{3}/);
    expect(edit.description).not.toMatch(/Adobe authorised|authorised reseller/i);
  });
});
