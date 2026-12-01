import { describe, expect, it } from "vitest";

import { formatIndianPhone } from "@/lib/phone-format";

describe("formatIndianPhone", () => {
  it("adds +91 to a bare mobile number", () => {
    expect(formatIndianPhone("9711492098")).toBe("+91 9711492098");
    expect(formatIndianPhone("97114 92098")).toBe("+91 9711492098");
    expect(formatIndianPhone("+919711492098")).toBe("+91 9711492098");
    expect(formatIndianPhone("91-9711492098")).toBe("+91 9711492098");
  });
  it("leaves anything else as typed", () => {
    expect(formatIndianPhone("+91 11 4000 0000")).toBe("+91 11 4000 0000");
    expect(formatIndianPhone("+971 4 123 4567")).toBe("+971 4 123 4567");
    expect(formatIndianPhone(null)).toBeNull();
  });
});
