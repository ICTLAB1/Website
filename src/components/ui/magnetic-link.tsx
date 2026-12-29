"use client";

import { useRef, useState, type ComponentPropsWithoutRef } from "react";

import { ButtonLink } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/** A `ButtonLink` that leans a few pixels toward the pointer when it is close. No effect on touch or reduced motion. */
export function MagneticLink(props: ComponentPropsWithoutRef<typeof ButtonLink>) {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef<HTMLSpanElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  return (
    <span
      ref={wrap}
      className="inline-flex p-3 -m-3"
      onPointerMove={(event) => {
        if (reduced || event.pointerType !== "mouse" || !wrap.current) return;
        const box = wrap.current.getBoundingClientRect();
        setOffset({ x: (event.clientX - (box.left + box.width / 2)) * 0.18, y: (event.clientY - (box.top + box.height / 2)) * 0.25 });
      }}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
    >
      <span className="inline-flex transition-transform duration-150 ease-out" style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}>
        <ButtonLink {...props} />
      </span>
    </span>
  );
}
