"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const DISMISSED_KEY = "ictlab.microsoft-price-notice.dismissed";

/**
 * The Microsoft price-change notice, as a large centred dialog on Microsoft pages.
 *
 * The wording is the owner's, word for word. It fades in at the centre of the screen a
 * moment after the page opens, over a dimmed backdrop. It is closed with the close
 * button, "Got it", a click outside it or the Escape key, and stays closed for the
 * rest of that visit (session storage), so it never nags from page to page. Under
 * "reduce motion" it simply appears, with no movement.
 */
export const PRICE_NOTICE_TITLE = "Price Change Notice";
export const PRICE_NOTICE_TEXT =
  "Effective January 1, 2027, Microsoft will update its commercial cloud pricing in select currencies as part of its annual review of local currency pricing. Expected price hike will be approx. 20% to 25% on NCE & Perpetual licenses respectively.";

export function MicrosoftPriceNotice() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.sessionStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      /* Storage can be blocked; the notice then shows once per page, which is acceptable. */
    }
    if (dismissed) return;
    const timer = window.setTimeout(() => setOpen(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function close() {
    setOpen(false);
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      /* See above. */
    }
  }

  if (!open || typeof document === "undefined") return null;

  // Rendered straight into <body> so no parent (a sticky header, a transformed wrapper) can offset or cover it.
  return createPortal(
    <div className="price-notice-backdrop fixed inset-0 z-[1000] grid place-items-center bg-graphite-900/55 p-4 backdrop-blur-[2px]" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="price-notice-title"
        aria-describedby="price-notice-text"
        onClick={(event) => event.stopPropagation()}
        className="price-notice relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(15,23,42,0.55)]"
      >
        <div className="h-1.5 w-full bg-shop-amber-500" aria-hidden="true" />
        <button
          type="button"
          onClick={close}
          aria-label="Close notice"
          className="absolute right-4 top-5 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-500 transition-colors hover:bg-surface-muted hover:text-graphite-900"
        >
          <svg width="16" height="16" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M2 2l10 10M12 2L2 12" />
          </svg>
        </button>
        <div className="flex flex-col gap-5 p-7 pr-14 sm:flex-row sm:gap-6 sm:p-10 sm:pr-16">
          <span
            aria-hidden="true"
            className="price-notice-icon grid h-14 w-14 shrink-0 place-items-center rounded-full bg-shop-amber-500 text-graphite-900"
          >
            <svg width="28" height="28" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 2 1 18h18L10 2zm-1 5h2v5H9V7zm0 6.5h2V15.5H9v-2z" />
            </svg>
          </span>
          <div>
            <h2 id="price-notice-title" className="text-2xl font-bold tracking-tight text-graphite-900 sm:text-[1.75rem]">
              {PRICE_NOTICE_TITLE}
            </h2>
            <p id="price-notice-text" className="mt-4 text-[17px] leading-relaxed text-ink-700 sm:text-lg">
              {PRICE_NOTICE_TEXT}
            </p>
            <button
              type="button"
              onClick={close}
              autoFocus
              className="mt-7 inline-flex cursor-pointer items-center rounded-(--radius-md) bg-graphite-900 px-6 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-graphite-800"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
