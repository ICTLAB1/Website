"use client";

import { useRef, type ReactNode } from "react";

/**
 * A row of article cards that scrolls sideways, with arrows on wide screens.
 *
 * The cards are plain server-rendered links inside the row, so every article is in the page
 * HTML for a crawler and reachable by keyboard; the arrows only call `scrollBy`. On touch
 * the row swipes with scroll-snap, and the next card peeks in to show there is more.
 */
export function PostCarousel({ children, label }: { children: ReactNode; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const move = (direction: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 280), behavior: "smooth" });
  };
  const arrow =
    "inline-flex h-10 w-10 items-center justify-center rounded-full border border-line-strong bg-white text-graphite-900 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-px hover:border-accent-700 hover:text-accent-700 hover:shadow-md active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700";
  return (
    <div>
      <div
        ref={row}
        role="group"
        aria-label={label}
        className="-mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <div className="mt-2 hidden justify-end gap-2 sm:flex">
        <button type="button" onClick={() => move(-1)} className={arrow} aria-label={`Previous in ${label}`}>
          &lsaquo;
        </button>
        <button type="button" onClick={() => move(1)} className={arrow} aria-label={`Next in ${label}`}>
          &rsaquo;
        </button>
      </div>
    </div>
  );
}
