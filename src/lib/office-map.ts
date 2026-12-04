/**
 * Map links for the office, built from the address in the site settings, so they can
 * never disagree with the address printed beside them.
 *
 * - `embed`: Google's keyless embed, for the iframe.
 * - `directions`: opens Google Maps with the office as the destination.
 * - `profile`: a Google Maps search for the business by name and address, which lands on
 *   its Google Business Profile listing.
 */
export function officeMapLinks(input: { name: string; address: string }) {
  const address = encodeURIComponent(input.address);
  return {
    embed: `https://www.google.com/maps?q=${encodeURIComponent(`${input.name}, ${input.address}`)}&output=embed`,
    directions: `https://www.google.com/maps/dir/?api=1&destination=${address}`,
    profile: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${input.name} ${input.address}`)}`,
  };
}

/** The pages that embed the map, and so need the map host in their frame policy. */
export const MAP_PAGES = ["/contact", "/microsoft-partner-delhi", "/autodesk-reseller-delhi", "/adobe-reseller-delhi"];
