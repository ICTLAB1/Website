import { describe, expect, it } from "vitest";

import { buildEnvelope, parseConnectionString, safePath } from "@/lib/error-monitoring";

const KEY = "11111111-2222-3333-4444-555555555555";

describe("error monitoring", () => {
  it("reads a connection string, and refuses a malformed or insecure one", () => {
    expect(parseConnectionString(`InstrumentationKey=${KEY};IngestionEndpoint=https://eastus-8.in.applicationinsights.azure.com/`)).toEqual({
      key: KEY,
      endpoint: "https://eastus-8.in.applicationinsights.azure.com/v2/track",
    });
    expect(parseConnectionString(undefined)).toBeNull();
    expect(parseConnectionString("InstrumentationKey=nope")).toBeNull();
    expect(parseConnectionString(`InstrumentationKey=${KEY};IngestionEndpoint=http://x.test/`)).toBeNull();
  });

  it("never carries a query string, headers or cookies", () => {
    expect(safePath("/thank-you?ref=ABC&email=a@b.c#x")).toBe("/thank-you");
    const envelope = buildEnvelope(KEY, Object.assign(new Error("boom"), { digest: "123" }), { path: "/x?email=a@b.c", method: "POST" }, { routePath: "/x", routeType: "action" });
    const text = JSON.stringify(envelope);
    expect(text).not.toContain("a@b.c");
    expect(envelope.data.baseData.properties).toMatchObject({ digest: "123", path: "/x", method: "POST" });
  });
});
