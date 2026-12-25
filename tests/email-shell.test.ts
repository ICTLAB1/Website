import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/layout/accreditation-strip", () => ({ currentPartnerBadges: async () => [] }));
vi.mock("@/lib/queries/certifications", () => ({ currentCertifications: async () => [] }));

import { greetingFirstName, renderEmailHtml, renderEmailText, type EmailContent } from "@/lib/emails/shell";
import type { SiteConfig } from "@/lib/site-config";

const config = {
  tradingName: "TechZoid",
  entityName: "ICT Lab Pvt Ltd",
  tagline: "One procurement partner. Multiple technology brands.",
  formattedAddress: "1 Example Road, New Delhi, Delhi 110001, India",
  email: { sales: "sales@example.com", support: null, enterprise: null },
} as unknown as SiteConfig;

const order: EmailContent = {
  eyebrow: "Order received",
  heading: "Thank you. We have your order.",
  greetingName: "ABHINAV JAIN",
  preheader: "Your order ORD-1 is recorded. Total $88.18.",
  reference: "ORD-2026-ENHYJ8",
  paragraphs: ["Thank you for your order.", "You are being taken to our card payment page."],
  linesTitle: "Your order",
  lines: [{ name: "Microsoft 365 Business Standard — Annual <1 yr>", sku: "MS-M365-BS-A1", quantity: 1, amount: "$80.16" }],
  totals: [
    { label: "Goods", value: "$80.16" },
    { label: "International payment processing fee (10%)", value: "$8.02" },
    { label: "Total to pay", value: "$88.18", strong: true },
  ],
  credentials: ["Microsoft Solutions Partner and CSP partner"],
};

describe("shared email layout", () => {
  it("shows reference, itemised table, totals, who we are and the postal address", () => {
    const html = renderEmailHtml(order, config);
    for (const needle of ["ORD-2026-ENHYJ8", "MS-M365-BS-A1", "$80.16", "$8.02", "$88.18", "Who we are", "Software licensing", "Microsoft Solutions Partner and CSP partner", "1 Example Road", "sales@example.com"]) {
      expect(html).toContain(needle);
    }
  });
  it("starts with a hidden preview line and declares its language", () => {
    const html = renderEmailHtml(order, config);
    expect(html).toContain('<html lang="en">');
    expect(html).toMatch(/display:none[^>]*>Your order ORD-1 is recorded/);
  });
  it("escapes anything that came from a customer or a catalogue", () => {
    const html = renderEmailHtml(order, config);
    expect(html).toContain("&lt;1 yr&gt;");
    expect(html).not.toContain("<1 yr>");
  });
  it("greets a name typed in capitals in ordinary case, and leaves other names alone", () => {
    expect(greetingFirstName("ABHINAV JAIN")).toBe("Abhinav");
    expect(greetingFirstName("Priya Sharma")).toBe("Priya");
    expect(greetingFirstName("McKenzie Ng")).toBe("McKenzie");
    expect(greetingFirstName("  ")).toBe("there");
  });
  it("is deliverable: one small logo, no tracking pixel, no shortener, own-domain links only", () => {
    const html = renderEmailHtml(order, config);
    const images = html.match(/<img\b[^>]*>/g) ?? [];
    expect(images).toHaveLength(1);
    expect(images[0]).toMatch(/alt="TechZoid"/);
    const hosts = new Set((html.match(/https?:\/\/[^"'\s<)]+/g) ?? []).map((u) => new URL(u).host));
    expect([...hosts].filter((h) => !["www.w3.org"].includes(h)).length).toBeLessThanOrEqual(1);
    expect(html).not.toMatch(/bit\.ly|tinyurl|\bt\.co\//);
  });
  it("has a complete plain-text twin with the same facts", () => {
    const text = renderEmailText(order, config);
    for (const needle of ["Hello Abhinav,", "ORD-2026-ENHYJ8", "Microsoft 365 Business Standard", "Total to pay: $88.18", "1 Example Road"]) {
      expect(text).toContain(needle);
    }
    expect(text).not.toMatch(/<(table|div|html|p)\b/);
  });
  it("ends with a text signature from the team, in both forms, and adds no image for it", () => {
    const html = renderEmailHtml(order, config);
    expect(html).toContain("Kind regards,");
    expect(html).toContain("The TechZoid team");
    expect(renderEmailText(order, config)).toContain("Kind regards,\nThe TechZoid team");
    expect(html.match(/<img\b/g)).toHaveLength(1);
  });
  it("still renders the older, simpler messages (no lines, no reference)", () => {
    const html = renderEmailHtml({ heading: "Your request has been logged", paragraphs: ["Thank you."], details: [["Reference", "T-1"]] }, config);
    expect(html).toContain("Your request has been logged");
    expect(html).toContain("T-1");
  });
  it("writes a preview when asked", () => {
    const dir = process.env.EMAIL_PREVIEW_DIR;
    if (!dir) return;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/overseas-order.html`, renderEmailHtml(order, config));
    writeFileSync(`${dir}/overseas-order.txt`, renderEmailText(order, config));
  });
});
