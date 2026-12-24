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
 * Christmas music plays only when the visitor presses the button on the card (browsers block sound that starts by
 * itself), and it stops the moment the pop-up closes. The track is credited on the card.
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

/** The track is played only when the visitor presses the button (browsers block sound that starts by itself). */
const MUSIC_SRC = "/festive/christmas-music.mp3";

const ALT =
  "Techzoid wishes you a Merry Christmas and a Happy New Year 2027. May this festive season fill your life with happiness, good health and success, and may the New Year 2027 bring new opportunities, greater growth and stronger partnerships.";

export function ChristmasGreeting() {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<Element | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  // The server cannot know what is in a visitor's browser, so its snapshot is "already seen", which renders nothing.
  const seen = useSyncExternalStore(never, () => alreadySeen(), () => true);
  const open = !isBusy(pathname) && !seen && !dismissed;

  const close = useCallback(() => {
    rememberSeen();
    setDismissed(true);
  }, []);

  function toggleMusic() {
    if (!audio.current) {
      // Created on the first press, so the file is not downloaded unless somebody asks for it.
      const element = new Audio(MUSIC_SRC);
      element.loop = true;
      element.addEventListener("pause", () => setPlaying(false));
      element.addEventListener("playing", () => setPlaying(true));
      audio.current = element;
    }
    if (audio.current.paused) void audio.current.play().catch(() => setPlaying(false));
    else audio.current.pause();
  }

  // The music stops whenever the pop-up is no longer open: closed, or the visitor moved to a page it stays off.
  useEffect(() => {
    if (open) return;
    const element = audio.current;
    if (!element) return;
    element.pause();
    element.removeAttribute("src");
    element.load();
    audio.current = null;
  }, [open]);

  // And when the component itself goes away.
  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    restoreFocusTo.current = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const stops = () => [...(panel.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    stops()[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key === "Tab") {
        // Focus is held inside the dialog: it cycles between the close button and the music button.
        const all = stops();
        const first = all[0];
        const last = all[all.length - 1];
        if (!first || !last) return;
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !panel.current?.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || !panel.current?.contains(active))) {
          event.preventDefault();
          first.focus();
        }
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
          className="block h-auto max-h-[calc(100dvh-8rem)] w-full object-contain"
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
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-graphite-200 bg-white px-3 py-2">
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={playing}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-meta font-semibold text-graphite-900 transition-colors hover:bg-graphite-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700"
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              {playing ? (
                <path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" />
              ) : (
                <path d="M6 3.8v12.4a.6.6 0 0 0 .9.5l10-6.2a.6.6 0 0 0 0-1L6.9 3.3a.6.6 0 0 0-.9.5z" />
              )}
            </svg>
            {playing ? "Pause Christmas music" : "Play Christmas music"}
          </button>
          <p className="text-label text-graphite-600">Music: &ldquo;Winter&rdquo; by Alex-Productions</p>
        </div>
      </div>
    </div>
  );
}
