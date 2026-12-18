"use client";

import { useEffect, useState } from "react";

const DISMISSED_KEY = "ictlab.microsoft-price-notice.dismissed";

/**
 * The Microsoft price-change notice, as a small pop-up card on Microsoft pages.
 *
 * The wording is the owner's, word for word. It slides in a moment after the page
 * opens, is closed with the button or the Escape key, and stays closed for the rest
 * of that visit (session storage), so it never nags from page to page. It does not
 * block the page, take focus or dim anything. Under "reduce motion" it simply
 * appears, with no movement.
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

  if (!open) return null;

  return (
    <aside
      role="region"
      aria-label={PRICE_NOTICE_TITLE}
      className="price-notice fixed right-3 top-24 z-40 w-[calc(100vw-1.5rem)] max-w-sm rounded-(--radius-lg) border border-shop-amber-500/60 bg-white p-4 pr-11 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.35)] sm:right-5"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close notice"
        className="absolute right-2.5 top-2.5 grid h-7 w-7 cursor-pointer place-items-center rounded-full text-ink-500 transition-colors hover:bg-surface-muted hover:text-graphite-900"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M2 2l10 10M12 2L2 12" />
        </svg>
      </button>
      <div className="flex gap-3">
        <span
          aria-hidden="true"
          className="price-notice-icon relative mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-shop-amber-500 text-graphite-900"
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 2 1 18h18L10 2zm-1 5h2v5H9V7zm0 6.5h2V15.5H9v-2z" />
          </svg>
        </span>
        <div>
          <p className="text-[15px] font-semibold text-graphite-900">{PRICE_NOTICE_TITLE}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-700">{PRICE_NOTICE_TEXT}</p>
        </div>
      </div>
    </aside>
  );
}
