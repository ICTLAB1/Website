import "server-only";

import { logger } from "@/lib/logger";
import { crmConnection } from "@/lib/crm/outbox";
import { signPayload } from "@/lib/crm/events";

/**
 * A link into the CRM's customer portal, for a customer signed in here.
 *
 * The CRM mints a short-lived link on request (its `portal-link` function) and
 * this redirects the browser straight to it. Two guards on this side:
 *
 * - The request is signed with the shared secret, so only this site can ask.
 * - The answer is accepted only if it is an https URL on the **same origin as
 *   the CRM we are configured to talk to**. A response that pointed somewhere
 *   else — a misconfigured CRM, a compromised proxy — would otherwise turn this
 *   route into an open redirect off a signed-in customer's session.
 */

/** Pure, so the redirect rule can be tested on its own. */
export function acceptablePortalUrl(candidate: unknown, crmOrigin: string): string | null {
  if (typeof candidate !== "string") return null;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" || url.origin !== crmOrigin) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Where the CRM's `portal-link` function is.
 *
 * Next to its other functions on the CRM's own origin by default (the Netlify
 * layout). A CRM hosted elsewhere — on Azure, say — sets `CRM_PORTAL_LINK_URL`
 * to wherever it serves that function. An override must be https and on the
 * same origin as the configured CRM endpoint, or it is ignored: it is a place
 * a signed request is sent, and it must never be pointed at a third party.
 */
export function portalLinkEndpoint(crmOrigin: string, override = process.env.CRM_PORTAL_LINK_URL): string {
  const fallback = `${crmOrigin}/.netlify/functions/portal-link`;
  if (!override?.trim()) return fallback;
  try {
    const url = new URL(override.trim());
    return url.protocol === "https:" && url.origin === crmOrigin ? url.toString() : fallback;
  } catch {
    return fallback;
  }
}

export async function portalLinkAvailable(): Promise<boolean> {
  return (await crmConnection()).connected;
}

export async function requestPortalLink(input: { crmQuoteId: string; email: string }): Promise<string | null> {
  const connection = await crmConnection();
  if (!connection.connected) return null;

  let origin: string;
  try {
    origin = new URL(connection.endpointUrl).origin;
  } catch {
    return null;
  }

  const body = JSON.stringify({ crmQuoteId: input.crmQuoteId, email: input.email });
  try {
    const response = await fetch(portalLinkEndpoint(origin), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-techzoid-signature": signPayload(body, connection.signingSecret),
      },
      body,
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      logger.warn("crm_portal_link_refused", { status: response.status });
      return null;
    }
    const data = (await response.json().catch(() => null)) as { url?: unknown } | null;
    return acceptablePortalUrl(data?.url, origin);
  } catch (error) {
    logger.warn("crm_portal_link_failed", { message: error instanceof Error ? error.message : String(error) });
    return null;
  }
}
