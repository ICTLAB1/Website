"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TabItem = { id: string; label: string; content: ReactNode };

/**
 * Tabs following the WAI-ARIA tabs pattern: roving tabindex, arrow-key
 * navigation, Home/End, and panels linked back to their tab.
 */
export function Tabs({ items, className }: { items: TabItem[]; className?: string }) {
  const baseId = useId();
  const [active, setActive] = useState(items[0]?.id ?? "");
  // The sliding bar under the selected tab. Until it has been measured (and with JavaScript off) the selected tab
  // draws its own underline, so nothing flashes or goes missing.
  const row = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const measure = () => {
      const tab = document.getElementById(`${baseId}-tab-${active}`);
      if (tab) setBar({ left: tab.offsetLeft, width: tab.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (row.current) observer.observe(row.current);
    return () => observer.disconnect();
  }, [active, baseId]);
  if (items.length === 0) return null;

  function move(offset: number) {
    const index = items.findIndex((item) => item.id === active);
    const next = items[(index + offset + items.length) % items.length];
    if (next) {
      setActive(next.id);
      document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
    }
  }

  return (
    <div className={className}>
      <div role="tablist" aria-label="Product information" className="scroll-x border-b border-line">
        <div ref={row} className="relative flex min-w-max gap-1">
          {bar ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 h-[3px] bg-shop-blue-700 transition-[left,width] duration-300 ease-out motion-reduce:transition-none"
              style={{ left: bar.left, width: bar.width }}
            />
          ) : null}
          {items.map((item) => {
            const selected = item.id === active;
            return (
              <button
                key={item.id}
                id={`${baseId}-tab-${item.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${item.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(item.id)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
                  if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
                  if (event.key === "Home") { event.preventDefault(); const first = items[0]; if (first) setActive(first.id); }
                  if (event.key === "End") { event.preventDefault(); const last = items[items.length - 1]; if (last) setActive(last.id); }
                }}
                className={cn(
                  "-mb-px border-b-[3px] px-5 py-3.5 text-[16.5px] font-semibold transition-colors",
                  selected
                    ? cn("text-shop-blue-700", bar ? "border-transparent" : "border-shop-blue-700")
                    : "border-transparent text-ink-500 hover:border-line-strong hover:text-graphite-800",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {items.map((item) => (
        <div
          key={item.id}
          id={`${baseId}-panel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== active}
          tabIndex={0}
          className="pt-6 focus-visible:outline-none"
        >
          {item.id === active ? item.content : null}
        </div>
      ))}
    </div>
  );
}
