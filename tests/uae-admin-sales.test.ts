import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { UAE_ENQUIRY_SOURCE, uaeEnquiryWhere } from "@/lib/queries/uae-admin";

describe("UAE admin enquiries and customers", () => {
  it("only ever looks at enquiries that came from techzoid.ae", () => {
    expect(UAE_ENQUIRY_SOURCE).toBe("techzoid.ae");
    expect(uaeEnquiryWhere()).toEqual({ leadSourceLabel: "techzoid.ae" });
    // A caller's filters are added to the source filter, never replace it.
    expect(uaeEnquiryWhere({ reference: "ENQ-1" })).toEqual({ leadSourceLabel: "techzoid.ae", reference: "ENQ-1" });
    expect(uaeEnquiryWhere({ leadSourceLabel: "other" } as never)).toEqual({ leadSourceLabel: "other" });
  });

  it("reads and changes enquiries only through the UAE-scoped helpers and a UAE staff check", () => {
    const queries = readFileSync("src/lib/queries/uae-admin.ts", "utf8");
    expect(queries).toContain('region: "AE"');
    expect(queries).not.toMatch(/passwordHash|password:/);
    const actions = readFileSync("src/app/uae-admin/actions.ts", "utf8");
    const update = actions.slice(actions.indexOf("export async function updateUaeEnquiry"));
    expect(update).toContain("requireUaeStaff()");
    expect(update).toContain("uaeEnquiryWhere({ reference: parsed.data.reference })");
    for (const file of [
      "src/app/uae-admin/enquiries/page.tsx",
      "src/app/uae-admin/enquiries/[reference]/page.tsx",
      "src/app/uae-admin/customers/page.tsx",
    ]) {
      expect(readFileSync(file, "utf8"), file).toContain("requireUaeStaff()");
    }
  });
});
