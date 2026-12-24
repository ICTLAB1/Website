"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * The Christmas and New Year 2027 greeting, shown once when somebody arrives.
 *
 * The supplied card is shown as it was designed. Its wording is repeated in the image's alt text, so a screen reader
 * gets the greeting and not just "image".
 *
 * ## It covers the page, so it is kept small in effect
 *
 * A pop-up over the page on arrival is the pattern search engines call an intrusive interstitial, on a site with a lot
 * of technical SEO behind it. So: once per visit, not once per page; Escape, the backdrop and a close button all dismiss
 * it; and it stays off pages where somebody is in the middle of a task (`BUSY_PATHS`). The image is not requested until it
 * opens, so it costs a page nothing while closed. Focus moves into the dialog and is held there while it is open, and
 * goes back where it came from on close.
 *
 * Its dates are in `lib/marketing/christmas-greeting`, checked on the server.
 */

/** The same key `scripts/verify/lib/festive.mjs` writes, so the test suites dismiss it as a visitor would. */
const SEEN_KEY = "techzoid.christmas.2026.seen";

/** Pages a greeting must not land on top of: signing in, forms, checkout, tracking and the staff area. */
const BUSY_PATHS = [
  "/admin",
  "/account",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/enquiry",
  "/buy",
  "/track-order",
  "/requirement",
  "/uploads",
];

function isBusy(pathname: string | null): boolean {
  if (!pathname) return true;
  return BUSY_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function alreadySeen(): boolean {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberSeen(): void {
  try {
    window.sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* Blocked storage: the greeting simply repeats. */
  }
}

const never = () => () => {};

const ALT =
  "Techzoid wishes you a Merry Christmas and a Happy New Year 2027. May this festive season fill your life with happiness, good health and success, and may the New Year 2027 bring new opportunities, greater growth and stronger partnerships.";

export function ChristmasGreeting() {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<Element | null>(null);

  // The server cannot know what is in a visitor's browser, so its snapshot is "already seen", which renders nothing.
  const seen = useSyncExternalStore(never, () => alreadySeen(), () => true);
  const open = !isBusy(pathname) && !seen && !dismissed;

  const close = useCallback(() => {
    rememberSeen();
    setDismissed(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    restoreFocusTo.current = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("button")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key === "Tab") {
        // The only control is the close button, so focus stays on it.
        event.preventDefault();
        panel.current?.querySelector<HTMLElement>("button")?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKeyDown);
      if (restoreFocusTo.current instanceof HTMLElement) restoreFocusTo.current.focus();
    };
  }, [open, close]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6">
      <div className="absolute inset-0 animate-fade-in bg-graphite-950/70" onClick={close} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Merry Christmas and a Happy New Year 2027"
        className="relative w-full max-w-[56rem] animate-scale-in overflow-hidden rounded-[--radius-lg] bg-white shadow-[--shadow-overlay]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/christmas-2027.webp"
          alt={ALT}
          width={1536}
          height={1024}
          className="block h-auto max-h-[88dvh] w-full object-contain"
        />
        <button
          type="button"
          onClick={close}
          className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-graphite-900 shadow-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700"
          aria-label="Close greeting"
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
