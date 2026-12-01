/**
 * The pull side of the CRM link.
 *
 * Pushing an event the moment it happens is fast, and it is also the first
 * thing to fail — a CRM that is redeploying, a network blip, a signing secret
 * rotated half an hour ago. So the CRM also *asks* once a minute: "what has
 * happened since the last thing I saw?". The answer is the same envelopes the
 * push would have carried, in order, and the CRM applies each exactly once by
 * its id — so a lead that arrived by both routes is one lead.
 *
 * Pure and dependency-free so the cursor rules can be tested without a database.
 */

export const FEED_MAX_LIMIT = 100;
export const FEED_DEFAULT_LIMIT = 50;

export type FeedCursor = { at: Date; id: string };

/** `<ISO time>|<event id>`: the id breaks ties between events in the same millisecond. */
export function formatCursor(cursor: FeedCursor): string {
  return `${cursor.at.toISOString()}|${cursor.id}`;
}

/** Null for anything that is not a cursor this side issued; callers start from the beginning. */
export function parseCursor(raw: string | null | undefined): FeedCursor | null {
  if (!raw) return null;
  const index = raw.indexOf("|");
  if (index < 1) return null;
  const at = new Date(raw.slice(0, index));
  const id = raw.slice(index + 1);
  if (Number.isNaN(at.getTime()) || id.length === 0 || id.length > 100) return null;
  return { at, id };
}

export function clampLimit(raw: string | null | undefined): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return FEED_DEFAULT_LIMIT;
  return Math.min(Math.floor(n), FEED_MAX_LIMIT);
}
