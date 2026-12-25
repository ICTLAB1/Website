/**
 * The international landing pages: `/global` and the pages under it.
 *
 * These pages carry no Indian tax or procurement wording, their sticky bar asks for a
 * quote rather than a call, and they put their own trust strip under the opening.
 * One test, used by the layout, the footer and the contact bar, so a new page under
 * `/global/` gets all three without a second list to keep in step.
 */
export function isInternationalPath(path: string | null | undefined): boolean {
  if (!path) return false;
  return path === "/global" || path.startsWith("/global/");
}
