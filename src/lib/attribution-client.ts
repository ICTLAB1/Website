import { CONSENT_KEY } from "@/lib/analytics";
import { cleanTouch, TOUCH_KEYS, type Touch } from "@/lib/lead-source";

/**
 * Remembering where a visitor came from, across visits.
 *
 * Two touches are kept, both first-party and never sent anywhere until the
 * visitor submits a form:
 *
 * - **first touch** — written once, on the first visit, and never overwritten;
 * - **last touch** — overwritten only by a visit that carries a UTM tag, an ad
 *   click ID or an external referrer. Clicking around the site does not count,
 *   so the campaign survives the three pages between landing and the form.
 *
 * Storage follows the site's cookie choice: `localStorage` for 90 days when the
 * visitor has accepted, `sessionStorage` (this tab only) otherwise.
 */

const STORAGE_KEY = "techzoid.attribution.v2";
const LEGACY_KEY = "techzoid.attribution";
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

type Stored = { first?: Touch; last?: Touch };

/** What the rest of the site reads: the last touch, plus the first as JSON. */
export type StoredAttribution = Touch & { first_touch?: string };

function consented(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === "granted";
  } catch {
    return false;
  }
}

function fresh(touch: Touch | undefined): Touch | undefined {
  if (!touch || Object.keys(touch).length === 0) return undefined;
  if (touch.at && Date.now() - touch.at > MAX_AGE_MS) return undefined;
  return touch;
}

function readFrom(storage: Storage): Stored {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Stored;
    return { first: fresh(cleanTouch(parsed.first)), last: fresh(cleanTouch(parsed.last)) };
  } catch {
    return {};
  }
}

function read(): Stored {
  try {
    // Persistent storage wins; the tab's copy covers visitors who have not accepted.
    const persistent = readFrom(window.localStorage);
    const session = readFrom(window.sessionStorage);
    return { first: persistent.first ?? session.first, last: persistent.last ?? session.last };
  } catch {
    return {};
  }
}

export function readAttribution(): StoredAttribution {
  const { first, last } = read();
  const result: StoredAttribution = { ...(last ?? first ?? {}) };
  if (first) result.first_touch = JSON.stringify(first);
  return result;
}

/** The two touches, for code that wants to compute a label. */
export function readTouches(): { first: Touch; last: Touch } {
  const { first, last } = read();
  return { first: first ?? {}, last: last ?? first ?? {} };
}

/** The referrer, when it is another site; empty for direct and internal visits. */
function externalReferrer(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const referrer = new URL(document.referrer);
    const strip = (host: string) => host.replace(/^www\./, "").toLowerCase();
    if (strip(referrer.hostname) === strip(window.location.hostname)) return undefined;
    // Host only: a full referrer URL can carry search terms or tokens.
    return referrer.hostname;
  } catch {
    return undefined;
  }
}

/** Call once per page view. */
export function captureAttribution(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    const touch: Touch = {};
    for (const key of TOUCH_KEYS) {
      if (key === "referrer" || key === "landing") continue;
      const value = params.get(key);
      if (value) touch[key] = value;
    }
    const referrer = externalReferrer();
    if (referrer) touch.referrer = referrer;

    const hasSignal = Object.keys(touch).length > 0;
    touch.landing = window.location.pathname;
    touch.at = Date.now();
    const clean = cleanTouch(touch);

    const stored = read();
    const next: Stored = {
      first: stored.first ?? clean,
      last: hasSignal || !stored.last ? clean : stored.last,
    };
    if (next.first === stored.first && next.last === stored.last) return;

    const storage = consented() ? window.localStorage : window.sessionStorage;
    storage.setItem(STORAGE_KEY, JSON.stringify(next));
    try {
      window.sessionStorage.removeItem(LEGACY_KEY);
    } catch {
      // nothing to clean
    }
  } catch {
    // Storage refused: the enquiry simply carries no source.
  }
}
