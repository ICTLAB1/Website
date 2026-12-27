import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({ Inter: () => ({ variable: "" }) }));
vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

describe("search engine ownership tag", () => {
  it("is on the root layout, so every page carries it", async () => {
    const { generateMetadata } = await import("@/app/layout");
    const metadata = await generateMetadata();
    expect(metadata.verification?.google).toBe("l4L_taa9qI45_jCBYwsxjUvP-60ufuMIp377QHoidqM");
  });
});
