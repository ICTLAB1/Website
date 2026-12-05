"use client";

import { useRef, type ReactNode } from "react";

/**
 * A horizontally scrolling row with previous and next buttons.
 *
 * The row is an ordinary scroll container with snap points, so touch, trackpad
 * and the keyboard (it is focusable) all work without the buttons; the buttons
 * are a convenience for a mouse. Hidden scrollbar, but never hidden overflow.
 */
export function Shelf({
  id,
  title,
  action,
  children,
  contained = true,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  /** False where the caller is already inside the page container. */
  contained?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  const move = (direction: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 240), behavior: "smooth" });
  };
  const arrow = "inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-strong bg-white text-graphite-900 hover:border-shop-blue-600 hover:text-shop-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shop-blue-600";
  return (
    <section aria-labelledby={id} className={contained ? "container-page py-6 lg:py-8" : "py-2"}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={id} className="text-[1.35rem] font-bold text-graphite-900">
          {title}
        </h2>
        <div className="flex items-center gap-3">
          {action}
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => move(-1)} className={arrow} aria-label={`Previous in ${title}`}>
              ‹
            </button>
            <button type="button" onClick={() => move(1)} className={arrow} aria-label={`Next in ${title}`}>
              ›
            </button>
          </div>
        </div>
      </div>
      <div
        ref={row}
        tabIndex={0}
        role="group"
        aria-label={title}
        className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}
