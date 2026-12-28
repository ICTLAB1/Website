import { describe, expect, it } from "vitest";

import { isIndiaOnlyPath, isUaePanelPath, uaeLinkable } from "@/lib/region";

describe("the UAE customer panel", () => {
  it("has sign-in, sign-up, password reset, confirmation and a small account area", () => {
    for (const path of [
      "/login",
      "/register",
      "/forgot-password",
      "/reset-password",
      "/verify-email",
      "/verify-email/required",
      "/account",
      "/account/profile",
      "/account/enquiries",
      "/account/enquiries/ENQ-1",
      "/account/quotes",
      "/account/quotes/QT-1",
      "/account/support",
      "/account/support/TKT-1",
    ]) {
      expect(isUaePanelPath(path), path).toBe(true);
      expect(uaeLinkable(path), path).toBe(true);
      expect(isIndiaOnlyPath(path), path).toBe(false);
    }
  });

  it("leaves orders, licences, renewals, devices, the company area and reviews to the Indian site", () => {
    for (const path of [
      "/account/orders",
      "/account/licences",
      "/account/renewals",
      "/account/devices",
      "/account/company",
      "/account/reviews",
      "/account/quotes/crm/abc",
    ]) {
      expect(isUaePanelPath(path), path).toBe(false);
      expect(isIndiaOnlyPath(path), path).toBe(true);
      expect(uaeLinkable(path), path).toBe(false);
    }
  });

  it("still sends staff and partner tools to the Indian site", () => {
    for (const path of ["/admin", "/crm", "/partner", "/buy"]) {
      expect(isUaePanelPath(path), path).toBe(false);
      expect(uaeLinkable(path), path).toBe(false);
    }
  });
});
