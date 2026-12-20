"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const DISMISSED_KEY = "ictlab.microsoft-price-notice.dismissed";

/**
 * The Microsoft price-change notice: a slim banner at the top of Microsoft pages.
 *
 * It sits in the flow of the page, above the content rather than over it, so it never covers
 * anything on a phone. It is closed with the X and stays closed for the rest of the visit
 * (session storage). The wording is neutral on purpose and does not state a percentage, because Microsoft's
 * announcement has not been confirmed with a source.
 */
export const PRICE_NOTICE_TITLE = "Price change notice";
export const PRICE_NOTICE_TEXT = "Microsoft has announced price changes from January 2027 — ask us for current pricing.";
export const PRICE_NOTICE_LINK = { label: "Ask us", href: "/get-a-quote/microsoft" } as const;

export function MicrosoftPriceNotice({ contained = true }: { contained?: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.sessionStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      /* Storage can be blocked; the banner then shows on each page, which is acceptable. */
    }
    if (dismissed) return;
    const timer = window.setTimeout(() => setOpen(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function close() {
    setOpen(false);
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      /* See above. */
    }
  }

  if (!open) return null;

  const bar = (
    <div
      role="region"
      aria-label={PRICE_NOTICE_TITLE}
      className="flex items-start gap-3 rounded-(--radius-md) border border-shop-amber-500/50 bg-amber-50 px-3.5 py-2.5 text-[14px] leading-snug text-graphite-900"
    >
      <span aria-hidden="true" className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-shop-amber-500 text-graphite-900">
        <svg width="11" height="11" viewBox="0 0 20 20" fill="currentColor">
          <path d="M9 3h2v9H9V3zm0 11h2v3H9v-3z" />
        </svg>
      </span>
      <p className="flex-1">
        {PRICE_NOTICE_TEXT}{" "}
        <Link href={PRICE_NOTICE_LINK.href} className="font-semibold underline underline-offset-2">
          {PRICE_NOTICE_LINK.label}
        </Link>
      </p>
      <button
        type="button"
        onClick={close}
        aria-label="Dismiss notice"
        className="-mr-1 grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full text-ink-500 transition-colors hover:bg-white hover:text-graphite-900"
      >
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M2 2l10 10M12 2L2 12" />
        </svg>
      </button>
    </div>
  );

  return contained ? <div className="container-page pt-3">{bar}</div> : <div className="pt-3">{bar}</div>;
}
