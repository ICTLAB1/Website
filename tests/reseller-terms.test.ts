import { describe, expect, it } from "vitest";
import { digestOf, fillTokens, namesMatch, parseTerms, placeholdersIn } from "@/lib/reseller/terms-text";

describe("terms text", () => {
  it("finds placeholders that block publishing", () => {
    expect(placeholdersIn("Law: [[GOVERNING LAW]]. Courts: [[COURTS]].")).toEqual(["GOVERNING LAW", "COURTS"]);
    expect(placeholdersIn("Nothing to fill.")).toEqual([]);
  });
  it("fills tokens and leaves unknown ones visible", () => {
    expect(fillTokens("By {{company}} at {{address}} {{nope}}", { company: "Acme", address: "1 Road" })).toBe("By Acme at 1 Road {{nope}}");
  });
  it("parses headings, paragraphs and lists", () => {
    const blocks = parseTerms("## One\n\nFirst para\nsecond line.\n\n- a\n- b\n\n## Two\nUnder heading.");
    expect(blocks.map((b) => b.type)).toEqual(["h", "p", "li", "h", "p"]);
    expect(blocks[1]).toEqual({ type: "p", text: "First para second line." });
    expect(blocks[2]).toEqual({ type: "li", items: ["a", "b"] });
  });
  it("hashes the exact text", () => {
    expect(digestOf("a")).toBe(digestOf("a"));
    expect(digestOf("a")).not.toBe(digestOf("a "));
  });
  it("matches a typed signature to the signatory, ignoring case and spacing only", () => {
    expect(namesMatch("  jane   DOE ", "Jane Doe")).toBe(true);
    expect(namesMatch("Jane D", "Jane Doe")).toBe(false);
    expect(namesMatch("Jane Doe", null)).toBe(false);
  });
});
