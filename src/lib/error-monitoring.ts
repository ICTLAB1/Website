/**
 * Server errors, reported to Azure Application Insights.
 *
 * Off until `APPLICATIONINSIGHTS_CONNECTION_STRING` is set, and then it posts
 * one exception record per failed request to the resource's own ingestion
 * endpoint — no SDK, so nothing is added to the bundle or the dependency tree.
 *
 * What it sends: the error's type and message, Next's digest, the route
 * pattern, the method and the path with its query string removed. What it never
 * sends: headers, cookies, the request body, a query string or any form value —
 * an address like `/thank-you?ref=…` or a failed enquiry must not put a
 * customer's details into a log.
 */

export type ConnectionString = { key: string; endpoint: string };

export function parseConnectionString(value: string | undefined): ConnectionString | null {
  if (!value) return null;
  const parts = Object.fromEntries(
    value
      .split(";")
      .map((part) => part.trim().split(/=(.*)/s))
      .filter(([name, rest]) => name && rest !== undefined)
      .map(([name, rest]) => [name!.toLowerCase(), rest!.trim()]),
  );
  const key = parts["instrumentationkey"];
  if (!key || !/^[0-9a-f-]{36}$/i.test(key)) return null;
  const raw = parts["ingestionendpoint"] ?? "https://dc.services.visualstudio.com";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    return { key, endpoint: `${url.origin}/v2/track` };
  } catch {
    return null;
  }
}

/** The path without a query string or fragment, and with long id-like segments left as they are. */
export function safePath(path: string): string {
  return (path.split(/[?#]/)[0] ?? "").slice(0, 200);
}

export function buildEnvelope(
  key: string,
  error: unknown,
  request: { path: string; method: string },
  context: { routePath?: string; routeType?: string },
  now = new Date(),
) {
  const err = error instanceof Error ? error : new Error(String(error));
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : undefined;
  return {
    name: "Microsoft.ApplicationInsights.Exception",
    time: now.toISOString(),
    iKey: key,
    tags: { "ai.cloud.role": "techzoid-web", "ai.operation.name": `${request.method} ${context.routePath ?? safePath(request.path)}` },
    data: {
      baseType: "ExceptionData",
      baseData: {
        ver: 2,
        severityLevel: 3,
        exceptions: [{ typeName: err.name, message: err.message.slice(0, 500), hasFullStack: false }],
        properties: {
          ...(digest ? { digest } : {}),
          path: safePath(request.path),
          method: request.method,
          ...(context.routeType ? { routeType: context.routeType } : {}),
        },
      },
    },
  };
}

export async function reportServerError(
  error: unknown,
  request: { path: string; method: string },
  context: { routePath?: string; routeType?: string },
): Promise<void> {
  const target = parseConnectionString(process.env.APPLICATIONINSIGHTS_CONNECTION_STRING);
  if (!target) return;
  try {
    await fetch(target.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(buildEnvelope(target.key, error, request, context)),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Reporting must never be the thing that fails a request.
  }
}
