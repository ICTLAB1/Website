import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** The ZoidFlow app domain does not exist yet, so nothing on the site may link to it. */
describe("the CRM page", () => {
  it("links to the enquiry form, not to an app that is not live", () => {
    for (const file of ["src/app/crm/page.tsx", "src/components/marketing/zoidflow-pricing.tsx", "src/lib/content/zoidflow.ts"]) {
      expect(readFileSync(join(process.cwd(), file), "utf8"), file).not.toContain("app.zoidflow.com");
    }
    const page = readFileSync(join(process.cwd(), "src/app/crm/page.tsx"), "utf8");
    expect(page).toContain('href="/enquiry"');
  });

  it("makes no claim about a free trial", () => {
    for (const file of ["src/app/crm/page.tsx", "src/components/marketing/zoidflow-pricing.tsx", "src/lib/content/zoidflow.ts"]) {
      expect(readFileSync(join(process.cwd(), file), "utf8"), file).not.toMatch(/free trial|14-day|14 days/i);
    }
  });
});
