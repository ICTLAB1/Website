import { describe, expect, it } from "vitest";

import { HUB_COPY } from "../prisma/content-migrations/hub-reseller-copy.data";
import { LOCAL_PAGES, LOCAL_PAGE_ROUTES } from "@/lib/content/local-pages";
import { brandHubPath } from "@/lib/brand-hubs";
import { officeMapLinks, MAP_PAGES } from "@/lib/office-map";

const SUFFIX = " | TechZoid";
const slugs = Object.keys(LOCAL_PAGES);

describe("the Delhi / NCR pages", () => {
  it("are the three that were asked for, each with a sitemap route and a map-friendly frame policy", () => {
    expect(slugs.sort()).toEqual(["adobe-reseller-delhi", "autodesk-reseller-delhi", "microsoft-partner-delhi"]);
    expect([...LOCAL_PAGE_ROUTES].sort()).toEqual(slugs.map((slug) => `/${slug}`).sort());
    for (const slug of slugs) expect(MAP_PAGES).toContain(`/${slug}`);
  });

  it.each(slugs)("%s: title under 60, description under 155, five FAQs, products listed", (slug) => {
    const page = LOCAL_PAGES[slug]!;
    expect(page.title.length).toBeLessThanOrEqual(60);
    expect(page.title.endsWith(SUFFIX)).toBe(true);
    expect(page.description.length).toBeGreaterThanOrEqual(140);
    expect(page.description.length).toBeLessThanOrEqual(154);
    expect(page.faqs).toHaveLength(5);
    expect(page.products.length).toBeGreaterThanOrEqual(5);
    expect(page.sections.length).toBeGreaterThanOrEqual(3);
  });

  it("are not near-duplicates: titles, H1s, intros and every FAQ question differ", () => {
    const pages = slugs.map((slug) => LOCAL_PAGES[slug]!);
    for (const key of ["title", "description", "h1", "intro"] as const) {
      expect(new Set(pages.map((page) => page[key])).size).toBe(pages.length);
    }
    const questions = pages.flatMap((page) => page.faqs.map((faq) => faq.question));
    expect(new Set(questions).size).toBe(questions.length);
    const headings = pages.flatMap((page) => page.sections.map((section) => section.heading));
    expect(new Set(headings).size).toBe(headings.length);
  });

  it("never type a rupee figure or an unconfirmed partner claim into the copy", () => {
    for (const slug of slugs) {
      const text = JSON.stringify(LOCAL_PAGES[slug]);
      expect(text, slug).not.toMatch(/₹|Rs\.? ?\d|INR ?\d/);
      expect(text, slug).not.toMatch(/\b(authori[sz]ed|official|premier|gold partner|certified partner)\b/i);
    }
  });
});

describe("the reseller hubs", () => {
  it("cover Microsoft, Adobe and Autodesk", () => {
    expect(HUB_COPY.map((hub) => hub.slug).sort()).toEqual(["adobe", "autodesk", "microsoft"]);
  });

  it.each(HUB_COPY.map((hub) => [hub.slug, hub] as const))("%s: title pattern, sizes, six FAQs", (_slug, hub) => {
    expect(hub.title).toMatch(/Reseller in India/);
    expect(hub.title + SUFFIX).toHaveLength(Math.min((hub.title + SUFFIX).length, 60));
    expect(hub.description.length).toBeGreaterThanOrEqual(140);
    expect(hub.description.length).toBeLessThanOrEqual(154);
    expect(hub.headline).toMatch(/^Authorised .+ Reseller in India$/);
    expect(hub.whyHeading).toMatch(/^Why buy /);
    expect(hub.faqs).toHaveLength(6);
    expect(JSON.stringify(hub)).not.toMatch(/₹/);
  });
});

describe("map and hub links", () => {
  it("embeds the office by address and links to the Google Business Profile listing itself", () => {
    const links = officeMapLinks({ name: "TechZoid Technologies Private Limited", address: "407, Pearl Business Park, New Delhi 110034" });
    expect(links.embed).toMatch(/^https:\/\/www\.google\.com\/maps\?q=.+&output=embed$/);
    // The profile's own cid link, not a search that could land on another listing.
    expect(links.profile).toBe("https://www.google.com/maps/place/?q=place_id:ChIJPz614eADDTkRptaKgvWRNyQ");
    expect(links.directions).toBe(links.profile);
  });

  it("sends the three big brands to their reseller hub and every other brand to its brand page", () => {
    expect(brandHubPath("microsoft")).toBe("/microsoft");
    expect(brandHubPath("adobe")).toBe("/adobe");
    expect(brandHubPath("autodesk")).toBe("/autodesk");
    expect(brandHubPath("hp")).toBe("/brands/hp");
  });
});
