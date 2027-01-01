"use server";

import { clientIp } from "@/lib/auth/request";
import { hit, LIMITS } from "@/lib/auth/rate-limit";
import { offlineGstinCheck } from "@/lib/gstin";
import { lookupGstinCached } from "@/lib/gstin-cache";
import { gstStatusOf, type GstinCheck } from "@/lib/gstin-check";

/**
 * "Fill this in from my GSTIN", for the quote forms.
 *
 * Runs on the server only: the provider's credentials never reach a browser, and the browser never
 * talks to the GST system. Public, because the quote forms are, so it is limited per address; a
 * cached answer costs nothing and is not counted against the limit.
 *
 * It fills in; it never blocks. Every outcome is a message and, where there is one, suggested values
 * the person can correct. Sending the form is never refused because a lookup could not be made.
 */
export async function checkGstin(entered: string): Promise<GstinCheck> {
  const offline = offlineGstinCheck(String(entered ?? "").slice(0, 40));
  if (offline.status === "empty" || offline.status === "partial")
    return { kind: "idle" };
  if (offline.status === "shape") {
    return {
      kind: "invalid",
      message:
        "That is not a GSTIN. It is 15 characters, for example 07AAAAA0000A1Z5.",
    };
  }
  if (offline.status === "checksum") {
    return {
      kind: "invalid",
      message:
        "That GSTIN does not pass its own check. One character is probably mistyped — please check it.",
    };
  }

  if (offline.status !== "ok") return { kind: "idle" };

  const ip = await clientIp();
  const result = await lookupGstinCached(offline.gstin, new Date(), {
    allow: () =>
      hit(
        `gstin:${ip ?? "anonymous"}`,
        LIMITS.gstinLookup.limit,
        LIMITS.gstinLookup.windowSeconds,
      ).allowed,
  });

  if (!result.ok) {
    if (result.reason === "not_found") {
      return {
        kind: "not_found",
        message:
          "The GST system has no record of that number. Please check it, or carry on and fill the form in yourself.",
      };
    }
    return {
      kind: "unavailable",
      message:
        result.reason === "not_configured" ||
        result.reason === "unreachable" ||
        result.reason === "refused"
          ? "We could not look this GSTIN up just now. The state and PAN shown come from the number itself; please fill in the rest."
          : "We could not check that GSTIN. Please fill the form in yourself.",
      stateName: offline.stateName,
      pan: offline.pan,
    };
  }

  const { details } = result;
  const gstStatus = gstStatusOf(details.status);
  const address =
    [details.address?.line1, details.address?.line2]
      .filter(Boolean)
      .join(", ") || null;
  return {
    kind: "found",
    gstStatus,
    statusText: details.status,
    message:
      gstStatus === "cancelled"
        ? "This GSTIN is shown as cancelled on the GST system, so we cannot quote against it. Please check the number or send us a current one."
        : gstStatus === "other"
          ? `The GST system shows this registration as ${details.status?.toLowerCase() ?? "not active"}. Please check it before we quote.`
          : details.source === "status"
            ? "This GSTIN is active. The GST system did not return a name or address, so please fill those in."
            : null,
    fields: {
      legalName: details.legalName,
      tradeName: details.tradeName,
      address,
      city: details.address?.city ?? null,
      state: details.address?.state ?? details.stateName ?? offline.stateName,
      pincode: details.address?.postcode ?? null,
    },
    stateName: offline.stateName,
    pan: offline.pan,
  };
}
