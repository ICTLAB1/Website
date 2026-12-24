/**
 * The Christmas and New Year 2027 greeting: when it runs.
 *
 * It runs until the end of 2 January 2027, India time. The end is an instant, not a calendar date: `new Date("2027-01-02")`
 * is midnight UTC, which is 05:30 on the 2nd in India, most of a day early. 2 January in India ends at 00:00 IST on the
 * 3rd, which is 18:30 UTC on the 2nd.
 *
 * Checked on the server (see `ChristmasGreetingGate`), so one clock decides for every visitor, and once the time has
 * passed the greeting is not rendered at all: no markup, no script, nothing for a crawler to read, and nobody has to
 * deploy anything to take it down.
 */
export const CHRISTMAS_GREETING_ENDS_AT = Date.parse("2027-01-02T18:30:00Z");

export function christmasGreetingIsRunning(now: number = Date.now()): boolean {
  return now < CHRISTMAS_GREETING_ENDS_AT;
}
