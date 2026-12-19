import { describe, expect, it } from "vitest";
import { EASY_SEARCH_META } from "@/lib/content/easy-search-seo";
import { BLOG_META_TITLES } from "@/lib/content/blog-snippets";

describe("Zoho Mail product description", () => {
  it("is 140-155 characters with a GST invoice mention", () => {
    const d = EASY_SEARCH_META["zoho-mail"]!.description!;
    for (const c of [null]) {
      const text = d(c);
      expect(text.length).toBeGreaterThanOrEqual(140);
      expect(text.length).toBeLessThanOrEqual(155);
      expect(text).toContain("GST invoice");
    }
  });
});

describe("keywords E1 (email) titles", () => {
  it("keeps every E1 title under 60 characters and ending | TechZoid", () => {
    const titles = [
      EASY_SEARCH_META["zoho-mail"]?.title,
      EASY_SEARCH_META["zoho-workplace"]?.title,
      BLOG_META_TITLES["secure-business-email-providers-india"],
    ];
    for (const t of titles) {
      expect(t).toBeTruthy();
      expect(t!.length).toBeLessThanOrEqual(60);
      expect(t!.endsWith("| TechZoid")).toBe(true);
    }
  });
});
