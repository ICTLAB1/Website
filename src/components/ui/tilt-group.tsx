"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Tilts whichever child marked `data-tilt` is under the pointer, by how fast the pointer is moving sideways, then eases
 * it back. One listener for the whole group, so the cards inside stay server-rendered. Mouse only; off for reduced motion.
 */
export function TiltGroup({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const state = useRef({ last: 0, tilt: 0, target: null as HTMLElement | null, raf: 0 });

  useEffect(() => {
    const s = state.current;
    return () => cancelAnimationFrame(s.raf);
  }, []);

  const tick = () => {
    const s = state.current;
    s.tilt *= 0.86;
    if (s.target) s.target.style.transform = `perspective(700px) rotateY(${s.tilt.toFixed(2)}deg)`;
    if (Math.abs(s.tilt) > 0.05) s.raf = requestAnimationFrame(tick);
    else {
      if (s.target) s.target.style.transform = "";
      s.raf = 0;
    }
  };

  return (
    <div
      ref={root}
      className={className}
      onPointerMove={(event) => {
        if (reduced || event.pointerType !== "mouse") return;
        const s = state.current;
        const card = (event.target as HTMLElement).closest<HTMLElement>("[data-tilt]");
        if (!card || !root.current?.contains(card)) return;
        if (s.target !== card) {
          if (s.target) s.target.style.transform = "";
          s.target = card;
          s.tilt = 0;
        }
        const velocity = event.clientX - (s.last || event.clientX);
        s.last = event.clientX;
        s.tilt = Math.max(-6, Math.min(6, s.tilt + velocity * 0.25));
        if (!s.raf) s.raf = requestAnimationFrame(tick);
      }}
      onPointerLeave={() => (state.current.last = 0)}
    >
      {children}
    </div>
  );
}
