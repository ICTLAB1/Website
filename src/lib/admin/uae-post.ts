/** Small helpers for articles written in the UAE admin. */

/** Whole minutes to read, at about 200 words a minute, never below 1. */
export function readMinutesFor(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(120, Math.max(1, Math.ceil(words / 200)));
}

/** Tags are typed one per line; blanks and repeats are dropped and at most 12 are kept. */
export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  for (const line of raw.split(/\r?\n/)) {
    const tag = line.trim().slice(0, 40);
    if (tag) seen.add(tag);
  }
  return [...seen].slice(0, 12);
}
