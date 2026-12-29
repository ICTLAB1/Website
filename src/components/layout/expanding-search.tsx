"use client";

import { useRef, useState } from "react";

/**
 * The search icon in the UAE top bar. It grows into a field when pressed and sends the visitor to the search page.
 * A real GET form: with JavaScript off, the icon is a submit button that opens the search page.
 */
export function ExpandingSearch() {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <form
      action="/search"
      role="search"
      className={`flex h-8 items-center overflow-hidden rounded-full transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none ${open ? "w-56 bg-white/15" : "w-8"}`}
    >
      <button
        type="submit"
        aria-label={open ? "Search" : "Open search"}
        aria-expanded={open}
        onClick={(event) => {
          if (!open) {
            event.preventDefault();
            setOpen(true);
            setTimeout(() => input.current?.focus(), 150);
          } else if (!input.current?.value.trim()) {
            event.preventDefault();
            setOpen(false);
          }
        }}
        className="grid h-8 w-8 shrink-0 place-items-center text-white/90 hover:text-white"
      >
        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 3.4 9.83l3.14 3.13a1 1 0 0 0 1.41-1.41l-3.13-3.14A5.5 5.5 0 0 0 9 3.5M5.5 9a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0" clipRule="evenodd" />
        </svg>
      </button>
      <input
        ref={input}
        type="search"
        name="q"
        placeholder="Search products"
        aria-label="Search products"
        tabIndex={open ? 0 : -1}
        onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
        className={`h-full min-w-0 flex-1 bg-transparent pr-3 text-[13px] text-white outline-none placeholder:text-white/60 transition-opacity duration-200 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
    </form>
  );
}
