import "server-only";

import { cachedGstinDetails } from "@/lib/gstin-cache";
import { normaliseGstin } from "@/lib/gstin";

/**
 * The GST lines that go in an enquiry's notes, so sales reads them without re-checking.
 *
 * Two things, kept apart on purpose. What the GST system said comes from our own 30-day cache,
 * never from the form, so it cannot be edited into something untrue. What the customer typed or
 * corrected in the boxes under the GSTIN is labelled as theirs.
 *
 * Reads the cache only: sending an enquiry never waits for, or pays for, a lookup.
 */

const clean = (value: FormDataEntryValue | null, max: number) =>
  String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, max);

export async function gstinNoteLines(
  formData: FormData,
  gstinEntered: string | undefined,
): Promise<string[]> {
  const gstin = normaliseGstin(gstinEntered);
  if (!gstin) return [];

  const lines: string[] = [];
  const registry = await cachedGstinDetails(gstin);
  if (registry) {
    const parts = [
      registry.legalName ? `legal name ${registry.legalName}` : null,
      registry.status ? `status ${registry.status}` : null,
    ].filter(Boolean);
    if (parts.length > 0)
      lines.push(`GST system says (for ${gstin}): ${parts.join(", ")}`);
  }

  const given = [
    ["trade name", clean(formData.get("gstinTradeName"), 160)],
    ["address", clean(formData.get("gstinAddress"), 300)],
    ["pincode", clean(formData.get("gstinPincode"), 6)],
    ["state", clean(formData.get("gstinState"), 80)],
  ].filter(([, value]) => value);
  if (given.length > 0) {
    lines.push(
      `Details confirmed by the customer: ${given.map(([name, value]) => `${name} ${value}`).join("; ")}`,
    );
  }
  return lines;
}
