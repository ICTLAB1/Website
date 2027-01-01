/**
 * The line printed for a certification badge.
 *
 * Only the DPIIT (Startup India) recognition shows its number, as the owner asked: "DPIIT Recognition No. DIPP208811",
 * plain text with no link. Every other certification prints its standard and nothing more, as before.
 */
export function certificationBadgeLabel(certification: { standard: string; reference?: string | null }): string {
  if (/startup india/i.test(certification.standard) && certification.reference?.trim()) {
    return `DPIIT Recognition No. ${certification.reference.trim()}`;
  }
  return certification.standard;
}
