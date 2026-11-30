import { ADS_CONVERSION_SEND_TO, CONVERSION_EVENTS } from "@/lib/analytics";
import { readTouches } from "@/lib/attribution-client";
import { leadSource } from "@/lib/lead-source";
import { rememberLead, trackLead } from "@/lib/meta-client";

/**
 * Telling the tag that something worth counting happened.
 *
 * A push onto `dataLayer`, which is the only thing this file does. Whether a
 * tag then fires, and whether it may read a cookie while doing so, is settled
 * by the container and by Consent Mode — neither of which belongs at a call
 * site that knows about enquiries.
 *
 * ## Why the guard
 *
 * A conversion counted twice is worse than one counted late: it inflates the
 * number an advertising budget is set from, and nothing about the report says
 * it happened. The handler this is called from can plausibly run again — a
 * retry, a double submit that the server answers from the same request, React
 * re-running an effect in development — so every call names what makes this
 * occurrence distinct, and the same occurrence is refused a second time.
 *
 * `sessionStorage` rather than a variable, because a variable is reset by a
 * refresh and refreshing a confirmation page is a thing people do. It holds a
 * flag saying "this reference has been counted" and nothing about the visitor;
 * a browser that refuses storage falls back to the variable, which is the safe
 * direction to fail — worst case a refresh counts twice, where the alternative
 * is not counting at all.
 */

const firedThisPageLoad = new Set<string>();

function keyFor(event: string, once: string): string {
  return `techzoid.counted.${event}.${once}`;
}

function alreadyCounted(key: string): boolean {
  if (firedThisPageLoad.has(key)) return true;
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function remember(key: string): void {
  firedThisPageLoad.add(key);
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Storage refused. The in-memory set still covers this page load, which is
    // the case that actually repeats.
  }
}

/**
 * GA4's `generate_lead`, once per lead.
 *
 * The event Google Ads imports as a key event for the quote conversion. Sent
 * with `gtag('event', …)` and no `send_to`, so it goes to the properties the
 * page was configured with (see `GA_MEASUREMENT_IDS`) and obeys Consent Mode
 * like every other measurement.
 *
 * Carries which form and which path, a flat value and a currency. Never a name,
 * an email, a phone number, the reference or a query string: only the form's
 * own id and `location.pathname`.
 *
 * Does nothing where the tag is not loaded — a developer's machine, a signed-in
 * path — because loading it there would override the policy that keeps
 * analytics off those pages. Called only after the server accepted the
 * submission, and de-duplicated on `once` so a retry or a refresh counts once.
 */
export function trackGenerateLead(once: string, form?: string): void {
  if (typeof window === "undefined") return;
  const key = keyFor("generate_lead", once);
  if (alreadyCounted(key)) return;
  remember(key);
  if (typeof window.gtag !== "function") return;
  window.gtag("event", "generate_lead", {
    form_name: form ?? "unknown",
    page_path: window.location?.pathname ?? "",
    value: 1,
    currency: "INR",
    lead_source_label: currentLeadSourceLabel(),
  });
}

/** The same label the enquiry email shows, computed from the stored touches. */
function currentLeadSourceLabel(): string {
  try {
    const { first, last } = readTouches();
    return leadSource(last, first).label;
  } catch {
    return "Direct / unknown";
  }
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Pushes a conversion event once.
 *
 * @param event one of `CONVERSION_EVENTS` — the exact string a container
 *   trigger is configured against
 * @param once what makes this occurrence distinct, such as the reference the
 *   server issued. Two calls with the same pair push once.
 * @param details extra keys pushed alongside the event, for a container or a
 *   report that wants to tell these occurrences apart.
 *
 * ## Why `details` exists
 *
 * Four forms on this site produce the same thing — somebody asking to be
 * quoted — and they belong to one conversion action, because a conversion
 * action is what a bidding strategy optimises towards and splitting one
 * intention across several of them starves each. But "which form" is a real
 * question for a report, and the answer is lost if every push looks identical.
 *
 * So the event name stays the unit of counting and this carries the
 * distinction. A container can read it into a parameter without a code change,
 * and if one of these forms should later become a conversion action of its own,
 * that too is a container change rather than a deploy.
 */
export function pushConversion(
  event: (typeof CONVERSION_EVENTS)[keyof typeof CONVERSION_EVENTS],
  once: string,
  details?: Readonly<Record<string, string>>,
): void {
  // Called from event handlers, so this should never be false. It is checked
  // anyway: a push that throws during a server render would take the page with
  // it, to record a statistic.
  if (typeof window === "undefined") return;

  const key = keyFor(event, once);
  if (alreadyCounted(key)) return;
  remember(key);

  /*
   * Created here if the tag has not already made it. On a page where analytics
   * is switched off — a developer's machine, a signed-in path — this leaves an
   * array nobody reads, which is the correct amount of nothing to happen.
   */
  window.dataLayer = window.dataLayer ?? [];
  // `event` last, and deliberately: a container trigger reads it, and a detail
  // key colliding with it would silently fire the wrong tag — or none.
  window.dataLayer.push({ ...details, event });

  /*
   * And the Ads conversion, reported from here rather than from a container.
   *
   * This is the counting half, so it sits behind the same de-duplication as
   * the push above: both run only once per reference, which is what stops a
   * refreshed confirmation page or a re-submitted form counting a second lead.
   *
   * Only the quote event. The other entries in `CONVERSION_EVENTS` are not
   * this conversion action, and sending them to the same `send_to` would file
   * a WhatsApp click as a quote request.
   *
   * Guarded on the function existing, because it does not on a page where
   * analytics is switched off — a developer's machine, a signed-in path — and
   * a statistic is not worth an exception on the success path of somebody's
   * enquiry.
   *
   * ## What this does not decide
   *
   * Whether Google counts it. `ad_storage` defaults to denied, so a visitor
   * who has not accepted produces a consent-denied report rather than a
   * conversion; and the container may hold a tag counting the same event, in
   * which case every lead counts twice. Both are settings rather than code —
   * see `ADS_CONVERSION_SEND_TO`.
   */
  if (event === CONVERSION_EVENTS.quoteFormSubmit && ADS_CONVERSION_SEND_TO) {
    if (typeof window.gtag === "function") {
      window.gtag("event", "conversion", { send_to: ADS_CONVERSION_SEND_TO });
    }
  }

  /*
   * And Meta's `Lead`, for the same occurrence and behind the same guard.
   *
   * Every form that counts a quote request comes through this function, which
   * is why Meta is told from here rather than from four call sites. The
   * reference is remembered so the thank-you page can report the lead if this
   * page could not (consent given there, or the navigation won the race); both
   * paths use the one event id, so Meta sees one lead. Does nothing unless the
   * visitor accepted analytics.
   */
  if (event === CONVERSION_EVENTS.quoteFormSubmit) {
    trackGenerateLead(once, details?.form);
    rememberLead(once);
    trackLead(once, details?.form);
  }
}
