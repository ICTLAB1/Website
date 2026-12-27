import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Every enquiry form tells the person, beside the button, what the details are for and where to read more.
 * Checked as source so a new form added without it is noticed.
 */
const FORMS = [
  "src/components/enquiry/landing-enquiry-form.tsx",
  "src/components/enquiry/bulk-quote-form.tsx",
  "src/components/enquiry/boq-upload-form.tsx",
  "src/components/enquiry/get-in-touch-card.tsx",
  "src/components/enquiry/requirement-form.tsx",
  "src/components/enquiry/global-enquiry-form.tsx",
  "src/components/enquiry/enquiry-basket.tsx",
  "src/components/marketing/contact-form.tsx",
];

describe("enquiry form privacy notice", () => {
  it.each(FORMS)("%s shows the notice", (path) => {
    expect(readFileSync(path, "utf8")).toContain("<FormPrivacyNotice");
  });

  it("links the privacy and cookie policies", () => {
    const source = readFileSync("src/components/ui/form-privacy-notice.tsx", "utf8");
    expect(source).toContain('href="/privacy"');
    expect(source).toContain('href="/cookie-policy"');
  });
});
