/**
 * Pages whose content was checked by a person on a stated day, so the page can say "Last reviewed" with that day.
 *
 * A date goes here only when the page was actually read through: its figures compared with the catalogue and its
 * answers compared with what the page promises. Add the day the review was done, not the day a file was touched. A page
 * that is not listed shows the older "Last updated" line, which follows its record.
 *
 * 29 December 2026: the five pages that lost search clicks in the second half of December (price articles and pages for
 * AutoCAD, Office LTSC Standard and Professional Plus, Windows 11 Pro, and the price list). The AutoCAD article is not
 * listed: an article carries its own "Last reviewed" date, set when the article is saved.
 */
export const REVIEWED_ON: Record<string, string> = {
  "/products/microsoft-office-ltsc-standard-2024": "2026-12-29",
  "/products/microsoft-office-ltsc-professional-plus-2024": "2026-12-29",
  "/products/windows-11-pro-upgrade": "2026-12-29",
  "/price-list": "2026-12-29",
};

export function reviewedOn(path: string): string | undefined {
  return REVIEWED_ON[path];
}
