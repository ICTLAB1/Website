import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { parseTags, readMinutesFor } from "@/lib/admin/uae-post";

describe("UAE articles", () => {
  it("works out read time from the length, never below one minute", () => {
    expect(readMinutesFor("hello world")).toBe(1);
    expect(readMinutesFor(Array(450).fill("word").join(" "))).toBe(3);
    expect(readMinutesFor(Array(100000).fill("word").join(" "))).toBe(120);
  });

  it("cleans tags: one per line, no blanks, no repeats, at most 12", () => {
    expect(parseTags("a\n\n b \na\r\nc")).toEqual(["a", "b", "c"]);
    expect(parseTags(Array.from({ length: 20 }, (_, i) => `t${i}`).join("\n"))).toHaveLength(12);
  });

  it("keeps the article actions behind the UAE staff check, in the UAE table only", () => {
    const actions = readFileSync("src/app/uae-admin/post-actions.ts", "utf8");
    expect(actions).toContain("requireUaeStaff()");
    expect(actions).toContain("prisma.uaePost");
    expect(actions).not.toMatch(/prisma\.blogPost/);
    for (const file of [
      "src/app/uae-admin/posts/page.tsx",
      "src/app/uae-admin/posts/new/page.tsx",
      "src/app/uae-admin/posts/[id]/page.tsx",
      "src/app/uae-admin/pages/page.tsx",
    ]) {
      expect(readFileSync(file, "utf8"), file).toContain("requireUaeStaff()");
    }
  });

  it("shows UAE articles on the UAE host only", () => {
    const content = readFileSync("src/lib/queries/content.ts", "utf8");
    const list = content.slice(content.indexOf("export const getPublishedPosts"));
    expect(list.indexOf("if (!(await isUae())) return publishedPostsAll(options);")).toBeGreaterThan(-1);
    expect(list.indexOf("uaePostsPublished()")).toBeGreaterThan(list.indexOf("if (!(await isUae()))"));
    const bySlug = content.slice(content.indexOf("export const getPostBySlug"), content.indexOf("export async function getPostCategories"));
    expect(bySlug.indexOf("await isUae()")).toBeLessThan(bySlug.indexOf("uaePostBySlug(slug)"));
    const sitemap = readFileSync("src/app/sitemap.ts", "utf8");
    expect(sitemap).toMatch(/if \(region === "AE"\) \{\s*\/\/ Articles written in the UAE admin/);
  });
});
