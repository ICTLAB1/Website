/**
 * When the on-site chat is staffed: 10:00 to 19:00 India time, Monday to Saturday.
 *
 * Decided from the clock in India, whatever the visitor's own time zone, so it reads the same everywhere. 19:00 itself
 * is closed. Sunday is closed all day.
 */
export const CHAT_HOURS_LABEL = "10 am to 7 pm, Monday to Saturday (India time)";

export function chatIsOpen(now: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekday = get("weekday");
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  if (weekday === "Sun") return false;
  return minutes >= 10 * 60 && minutes < 19 * 60;
}
