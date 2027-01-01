import { registrationIsActive } from "@/lib/gstin-lookup-status";

/** What a form gets back about a GSTIN. Plain data: it crosses from the server to the browser. */
export type GstinCheck =
  | { kind: "idle" }
  | { kind: "invalid"; message: string }
  | { kind: "not_found"; message: string }
  | {
      kind: "unavailable";
      message: string;
      stateName: string | null;
      pan: string | null;
    }
  | {
      kind: "found";
      gstStatus: "active" | "cancelled" | "other";
      /** The registry's own word ("Active", "Cancelled", "Suspended"). */
      statusText: string | null;
      message: string | null;
      fields: {
        legalName: string | null;
        tradeName: string | null;
        address: string | null;
        city: string | null;
        state: string | null;
        pincode: string | null;
      };
      stateName: string | null;
      pan: string | null;
    };

export function gstStatusOf(
  status: string | null,
): "active" | "cancelled" | "other" {
  if (registrationIsActive(status)) return "active";
  return status?.trim().toLowerCase().startsWith("cancel")
    ? "cancelled"
    : "other";
}
