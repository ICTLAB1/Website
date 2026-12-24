import { describe, expect, it } from "vitest";
import { CHRISTMAS_GREETING_ENDS_AT, christmasGreetingIsRunning } from "@/lib/marketing/christmas-greeting";

// The date a greeting stops is a promise: pinned from both sides, in India time.
describe("the Christmas and New Year 2027 greeting window", () => {
  const ist = (iso: string) => Date.parse(`${iso}+05:30`);
  it("runs through the whole of 2 January 2027, India time", () => {
    expect(christmasGreetingIsRunning(ist("2026-12-24T09:00:00"))).toBe(true);
    expect(christmasGreetingIsRunning(ist("2027-01-02T23:59:59"))).toBe(true);
    expect(christmasGreetingIsRunning(Date.parse("2027-01-02T18:29:59Z"))).toBe(true);
  });
  it("stops at midnight India time, not at midnight UTC", () => {
    expect(christmasGreetingIsRunning(ist("2027-01-03T00:00:00"))).toBe(false);
    expect(christmasGreetingIsRunning(ist("2027-12-02T12:00:00"))).toBe(false);
  });
  it("ends at 18:30 UTC on 2 January", () => {
    expect(new Date(CHRISTMAS_GREETING_ENDS_AT).toISOString()).toBe("2027-01-02T18:30:00.000Z");
  });
});
