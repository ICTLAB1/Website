"use client";

import { useEffect, useId, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/**
 * A submit button for an action that is hard to undo: it has to be held down, and the form is sent only when the
 * hold completes. Letting go early cancels. It works from the keyboard (hold Space or Enter) and shortens the hold
 * for people who have asked for reduced motion, so the fill is never the only thing standing between a click and the
 * action.
 */
export function HoldButton({
  label,
  pendingLabel,
  pending,
  variant = "danger",
  holdMs = 1100,
}: {
  label: string;
  pendingLabel: string;
  pending: boolean;
  variant?: "primary" | "outline" | "danger";
  holdMs?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const hintId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const duration = reduced ? Math.min(holdMs, 500) : holdMs;

  useEffect(() => {
    if (!holding) return;
    const startedAt = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - startedAt) / duration);
      setProgress(p);
      if (p >= 1) {
        setHolding(false);
        button.current?.form?.requestSubmit();
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [holding, duration]);

  const begin = () => {
    if (!pending) setHolding(true);
  };
  const release = () => {
    setHolding(false);
    setProgress(0);
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={pending}
        aria-describedby={hintId}
        onPointerDown={begin}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onKeyDown={(event) => {
          if ((event.key === " " || event.key === "Enter") && !event.repeat) {
            event.preventDefault();
            begin();
          }
        }}
        onKeyUp={release}
        onContextMenu={(event) => event.preventDefault()}
        className={cn(buttonClass({ variant }), "relative select-none overflow-hidden")}
      >
        <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-black/25" style={{ width: `${progress * 100}%` }} />
        <span className="relative">{pending ? pendingLabel : holding ? "Keep holding…" : label}</span>
      </button>
      <span id={hintId} className="mt-1.5 block text-[12.5px] text-ink-500">
        Press and hold to confirm. Let go to cancel.
      </span>
    </>
  );
}
