import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { SEO_POSTS } from "../prisma/content-migrations/seo-posts.generated";
import { LOCAL_PAGES } from "@/lib/content/local-pages";
import { OWNER_LINKS } from "@/lib/content/owner-links";
import { PLANS_PAGES } from "@/lib/content/plans";
import { RESELLER_INDIA } from "@/lib/content/reseller-india";
import { PAGE_EDITS, POST_EDITS } from "../prisma/content-migrations/2026-12-page-purposes";

/**
 * Two pages that share a title compete for the same search, and Google picks one of them.
 * This collects every title written in the repository (the pages kept in the database are
 * covered by `scripts/check-duplicate-titles.mjs`, which reads the live sitemap) and fails
 * if any two indexable pages share one. The site name is ignored when comparing.
 */
const norm = (title: string) => title.replace(/\s*\|\s*TechZoid\s*$/i, "").trim().toLowerCase();

function seoJsonTitles(): Array<{ source: string; title: string }> {
  const dir = path.join(process.cwd(), "content/seo");
  const out: Array<{ source: string; title: string }> = [];
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".json") && !name.startsWith("_"))) {
    const data = JSON.parse(readFileSync(path.join(dir, file), "utf8")) as Record<string, unknown>;
    if (typeof data.seoTitle === "string") out.push({ source: file, title: data.seoTitle });
  }
  return out;
}

function allTitles(): Array<{ source: string; title: string }> {
  return [
    ...seoJsonTitles(),
    ...Object.values(PLANS_PAGES).map((page) => ({ source: `plans:${page.slug}`, title: page.title })),
    ...Object.values(LOCAL_PAGES).map((page) => ({ source: `local:${page.slug}`, title: page.title })),
    ...Object.values(RESELLER_INDIA).map((page) => ({ source: `reseller:${page.slug}`, title: page.title })),
    ...SEO_POSTS.map((post) => ({ source: `post:${post.slug}`, title: post.title })),
    ...POST_EDITS.map((post) => ({ source: `post:${post.slug}`, title: post.title })),
    ...PAGE_EDITS.map((page) => ({ source: `page:${page.slug}`, title: page.title })),
    {
      source: "price-list",
      title: /const TITLE = "([^"]+)"/.exec(readFileSync(path.join(process.cwd(), "src/app/microsoft-365-price-list/page.tsx"), "utf8"))![1]!,
    },
  ];
}

describe("page titles", () => {
  it("are not shared by two pages", () => {
    // A post replaced by a later edit is the same page; keep the last title written for each source.
    const bySource = new Map<string, string>();
    for (const entry of allTitles()) bySource.set(entry.source, entry.title);

    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const [source, title] of bySource) {
      const key = norm(title);
      const other = seen.get(key);
      if (other && other.replace(/^post:/, "") !== source.replace(/^post:/, "")) clashes.push(`"${title}": ${other} and ${source}`);
      else seen.set(key, source);
    }
    expect(clashes).toEqual([]);
  });

  it("separate the pages that used to compete for 'price in India'", () => {
    const edits = new Map(PAGE_EDITS.map((edit) => [edit.slug, edit.title]));
    expect(edits.get("microsoft-365")).not.toMatch(/price in india/i);
    expect(edits.get("autocad")).not.toMatch(/price in india/i);
    expect(PLANS_PAGES["microsoft-365-business-plans-and-pricing"]!.title).not.toMatch(/price in india/i);
    expect(PLANS_PAGES["adobe-plans-and-pricing"]!.title).not.toMatch(/price in india/i);
  });
});

describe("owner links", () => {
  it("each opening paragraph links to the owner with the exact search phrase", () => {
    for (const [pagePath, link] of Object.entries(OWNER_LINKS)) {
      expect(link.href, pagePath).toMatch(/^\/(blog|products)\//);
      expect(link.href, pagePath).not.toBe(pagePath);
      expect(link.phrase, pagePath).toMatch(/price in India$/);
    }
  });
});
