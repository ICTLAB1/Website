import { describe, expect, it } from "vitest";

import { AUTOCAD_PICKER, M365_PICKER, pick } from "@/lib/pickers";
import { googleRatingLabel } from "@/lib/trust";

describe("plan pickers", () => {
  it("gives no answer until every question is answered", () => {
    expect(pick(M365_PICKER, { people: "small" })).toBeNull();
  });

  it("recommends the plan the answers call for", () => {
    const base = { people: "small", apps: "no", security: "no", sensitive: "no" };
    expect(pick(M365_PICKER, base)).toBe("microsoft-365-business-basic");
    expect(pick(M365_PICKER, { ...base, apps: "yes" })).toBe("microsoft-365-business-standard");
    expect(pick(M365_PICKER, { ...base, apps: "yes", security: "yes" })).toBe("microsoft-365-business-premium");
    expect(pick(M365_PICKER, { ...base, sensitive: "yes" })).toBe("microsoft-365-business-premium");
    expect(pick(M365_PICKER, { ...base, people: "large" })).toBe("microsoft-365-e3");
  });

  it("chooses between AutoCAD and AutoCAD LT", () => {
    expect(pick(AUTOCAD_PICKER, { threed: "no", specialised: "no", automation: "no" })).toBe("autocad-lt");
    expect(pick(AUTOCAD_PICKER, { threed: "yes", specialised: "no", automation: "no" })).toBe("autocad");
    expect(pick(AUTOCAD_PICKER, { threed: "no", specialised: "no", automation: "yes" })).toBe("autocad");
  });
});

describe("trust", () => {
  it("words the Google rating the same everywhere", () => {
    expect(googleRatingLabel(4.6, 24)).toBe("★ 4.6 on Google · 24 reviews");
    expect(googleRatingLabel(5, 1)).toBe("★ 5.0 on Google · 1 review");
  });
});
