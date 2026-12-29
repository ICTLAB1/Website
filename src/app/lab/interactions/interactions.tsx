"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Demo({ n, title, note, children }: { n: number; title: string; note: string; children: ReactNode }) {
  return (
    <section className="rounded-(--radius-lg) border border-line bg-white p-5">
      <h2 className="text-[16px] font-semibold text-graphite-900">
        {n}. {title}
      </h2>
      <p className="mt-1 text-[13.5px] text-ink-600">{note}</p>
      <div className="mt-5 flex min-h-36 items-center justify-center">{children}</div>
    </section>
  );
}

/* 1. Search expand ------------------------------------------------------------------------------------------------- */
function SearchExpand() {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      className={`flex h-11 items-center overflow-hidden rounded-full border border-line-strong bg-white transition-[width] duration-300 ease-out motion-reduce:transition-none ${open ? "w-64" : "w-11"}`}
    >
      <button
        type="button"
        aria-label={open ? "Close search" : "Open search"}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open) setTimeout(() => input.current?.focus(), 120);
        }}
        className="grid h-11 w-11 shrink-0 place-items-center text-graphite-900"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
      <input
        ref={input}
        type="search"
        placeholder="Search products"
        tabIndex={open ? 0 : -1}
        onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
        className={`h-full min-w-0 flex-1 bg-transparent pr-4 text-sm outline-none transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

/* 2. Skeleton handoff ---------------------------------------------------------------------------------------------- */
function SkeletonHandoff() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (loaded) return;
    const timer = setTimeout(() => setLoaded(true), 1600);
    return () => clearTimeout(timer);
  }, [loaded]);
  return (
    <div className="w-full max-w-xs">
      <div className="relative h-28 rounded-(--radius-md) border border-line p-4">
        <div className={`absolute inset-4 space-y-2.5 transition-opacity duration-500 ${loaded ? "opacity-0" : "opacity-100"}`} aria-hidden={loaded}>
          <div className="lab-shimmer h-4 w-2/3 rounded" />
          <div className="lab-shimmer h-3 w-full rounded" />
          <div className="lab-shimmer h-3 w-5/6 rounded" />
        </div>
        <div className={`absolute inset-4 transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`} aria-hidden={!loaded}>
          <p className="text-[15px] font-semibold text-graphite-900">Microsoft 365 Business Standard</p>
          <p className="mt-1.5 text-[13px] text-ink-600">Same box, same layout: the real content takes over from the placeholder.</p>
        </div>
      </div>
      <button type="button" onClick={() => setLoaded(false)} className="mt-3 text-[13px] font-medium text-accent-700 underline">
        Load again
      </button>
    </div>
  );
}

/* 3. Tab pill glide ------------------------------------------------------------------------------------------------ */
function TabPillGlide() {
  const tabs = ["Overview", "Pricing", "Support"];
  const [active, setActive] = useState(0);
  const [pill, setPill] = useState({ left: 0, width: 0 });
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  useEffect(() => {
    const el = refs.current[active];
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
  }, [active]);
  return (
    <div role="tablist" className="relative inline-flex rounded-full bg-line/60 p-1">
      <span
        aria-hidden="true"
        className="absolute inset-y-1 rounded-full bg-white shadow transition-[left,width] duration-300 ease-out motion-reduce:transition-none"
        style={{ left: pill.left, width: pill.width }}
      />
      {tabs.map((tab, index) => (
        <button
          key={tab}
          ref={(el) => {
            refs.current[index] = el;
          }}
          role="tab"
          aria-selected={active === index}
          type="button"
          onClick={() => setActive(index)}
          className={`relative z-10 rounded-full px-4 py-2 text-sm font-medium transition-colors ${active === index ? "text-graphite-900" : "text-ink-600"}`}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

/* 4. Toggle squash ------------------------------------------------------------------------------------------------- */
function ToggleSquash() {
  const [on, setOn] = useState(false);
  const [pressed, setPressed] = useState(false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Email me renewal reminders"
      onClick={() => setOn((value) => !value)}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={`relative h-9 w-16 rounded-full transition-colors duration-200 ${on ? "bg-accent-600" : "bg-line-strong"}`}
    >
      <span
        aria-hidden="true"
        className="absolute top-1 h-7 rounded-full bg-white shadow transition-[left,width] duration-200 ease-out motion-reduce:transition-none"
        style={{ width: pressed ? 36 : 28, left: on ? (pressed ? 24 : 32) : 4 }}
      />
    </button>
  );
}

/* 5. Origin-aware menu --------------------------------------------------------------------------------------------- */
function OriginMenu() {
  const [open, setOpen] = useState<"left" | "right" | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const menu = (side: "left" | "right") => (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open === side}
        onClick={() => setOpen(open === side ? null : side)}
        className="rounded-(--radius-md) border border-line-strong bg-white px-4 py-2 text-sm font-medium"
      >
        Menu
      </button>
      <ul
        role="menu"
        className={`absolute top-full z-10 mt-2 w-40 rounded-(--radius-md) border border-line bg-white p-1 text-sm shadow-lg transition duration-200 ease-out motion-reduce:transition-none ${side === "left" ? "left-0 origin-top-left" : "right-0 origin-top-right"} ${open === side ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0"}`}
      >
        {["Rename", "Duplicate", "Archive"].map((item) => (
          <li key={item} role="none">
            <button type="button" role="menuitem" tabIndex={open === side ? 0 : -1} onClick={() => setOpen(null)} className="w-full rounded px-3 py-2 text-left hover:bg-line/50">
              {item}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div ref={box} className="flex w-full max-w-sm items-start justify-between pb-24">
      {menu("left")}
      {menu("right")}
    </div>
  );
}

/* 6. Magnetic button ----------------------------------------------------------------------------------------------- */
function MagneticButton() {
  const reduced = usePrefersReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={wrap}
      className="grid h-28 w-60 place-items-center"
      onPointerMove={(event) => {
        if (reduced || !wrap.current) return;
        const box = wrap.current.getBoundingClientRect();
        setOffset({ x: (event.clientX - (box.left + box.width / 2)) * 0.3, y: (event.clientY - (box.top + box.height / 2)) * 0.4 });
      }}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
    >
      <button
        type="button"
        className="rounded-full bg-accent-600 px-6 py-3 text-sm font-semibold text-white transition-transform duration-150 ease-out"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      >
        Request a quote
      </button>
    </div>
  );
}

/* 7. Button to progress -------------------------------------------------------------------------------------------- */
function ButtonToProgress() {
  const [state, setState] = useState<"idle" | "working" | "done">("idle");
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (state !== "working") return;
    const timer = setInterval(() => {
      setValue((current) => {
        if (current >= 100) {
          clearInterval(timer);
          setState("done");
          return 100;
        }
        return current + 5;
      });
    }, 60);
    return () => clearInterval(timer);
  }, [state]);
  return (
    <button
      type="button"
      disabled={state === "working"}
      onClick={() => {
        if (state === "done") {
          setState("idle");
          setValue(0);
        } else if (state === "idle") setState("working");
      }}
      className={`relative h-11 overflow-hidden rounded-full bg-graphite-900 text-sm font-semibold text-white transition-[width] duration-300 ease-out motion-reduce:transition-none ${state === "working" ? "w-56" : "w-44"}`}
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-accent-600" style={{ width: `${value}%` }} />
      <span className="relative">{state === "idle" ? "Send enquiry" : state === "working" ? `Sending… ${value}%` : "Sent ✓ (again)"}</span>
    </button>
  );
}

/* 8. Velocity tilt ------------------------------------------------------------------------------------------------- */
function VelocityTilt() {
  const reduced = usePrefersReducedMotion();
  const card = useRef<HTMLDivElement>(null);
  const state = useRef({ last: 0, tilt: 0 });
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    const tick = () => {
      const s = state.current;
      s.tilt *= 0.88;
      if (card.current) card.current.style.transform = `perspective(600px) rotateY(${s.tilt.toFixed(2)}deg)`;
      if (Math.abs(s.tilt) > 0.05) raf = requestAnimationFrame(tick);
      else setMoving(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving]);
  return (
    <div
      className="grid h-36 w-full max-w-xs place-items-center"
      onPointerMove={(event) => {
        if (reduced) return;
        const s = state.current;
        const velocity = event.clientX - (s.last || event.clientX);
        s.last = event.clientX;
        s.tilt = Math.max(-18, Math.min(18, s.tilt + velocity * 0.6));
        setMoving(true);
      }}
      onPointerLeave={() => (state.current.last = 0)}
    >
      <div ref={card} className="w-48 rounded-(--radius-lg) border border-line bg-white p-5 text-center shadow-md will-change-transform">
        <p className="text-[15px] font-semibold text-graphite-900">Move the pointer quickly across this area</p>
      </div>
    </div>
  );
}

/* 9. Hold to confirm ----------------------------------------------------------------------------------------------- */
function HoldToConfirm() {
  const reduced = usePrefersReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const holdMs = reduced ? 600 : 1200;
  useEffect(() => {
    if (!holding) return;
    const startedAt = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - startedAt) / holdMs);
      setProgress(p);
      if (p >= 1) {
        setDone(true);
        setHolding(false);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [holding, holdMs]);
  const begin = () => {
    if (!done) setHolding(true);
  };
  const release = () => {
    setHolding(false);
    if (!done) setProgress(0);
  };
  return (
    <div className="text-center">
      <button
        type="button"
        onPointerDown={begin}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onKeyDown={(event) => (event.key === " " || event.key === "Enter") && !event.repeat && begin()}
        onKeyUp={release}
        className="relative h-12 w-56 select-none overflow-hidden rounded-(--radius-md) border border-red-300 bg-white text-sm font-semibold text-red-700"
      >
        <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-red-200" style={{ width: `${progress * 100}%` }} />
        <span className="relative">{done ? "Deleted ✓" : progress > 0 ? "Keep holding…" : "Hold to delete"}</span>
      </button>
      {done ? (
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setProgress(0);
          }}
          className="mt-3 block w-full text-[13px] font-medium text-accent-700 underline"
        >
          Reset
        </button>
      ) : (
        <p className="mt-2 text-[12.5px] text-ink-500">Press and hold. Let go early to cancel.</p>
      )}
    </div>
  );
}

/* 10. Liquid heart ------------------------------------------------------------------------------------------------- */
function LiquidHeart() {
  const [liked, setLiked] = useState(false);
  const heart = "M12 21s-7.5-4.6-9.6-9.2C1 8.6 2.8 5 6.2 5c2 0 3.4 1.1 4.3 2.4.5.7 1 .7 1.5 0C12.9 6.1 14.3 5 16.3 5c3.4 0 5.2 3.6 3.8 6.8C19.5 16.4 12 21 12 21Z";
  return (
    <button type="button" aria-pressed={liked} aria-label={liked ? "Remove from saved" : "Save"} onClick={() => setLiked((value) => !value)} className="h-24 w-24">
      <svg viewBox="0 0 24 24" className="h-full w-full overflow-visible">
        <defs>
          <clipPath id="lab-heart-clip">
            <path d={heart} />
          </clipPath>
        </defs>
        <g clipPath="url(#lab-heart-clip)">
          <g className={`lab-liquid ${liked ? "lab-liquid-full" : ""}`}>
            <path d="M-12 0 q6 -2.5 12 0 t12 0 t12 0 t12 0 V30 H-12 Z" fill="#e11d48" />
          </g>
        </g>
        <path d={heart} fill="none" stroke="#e11d48" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function Interactions() {
  return (
    <>
      <style>{`
        .lab-shimmer{background:linear-gradient(90deg,#e8ebf0 25%,#f5f6f8 50%,#e8ebf0 75%);background-size:200% 100%;animation:lab-shimmer 1.2s linear infinite}
        @keyframes lab-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
        .lab-liquid{transform:translateY(24px);transition:transform .9s cubic-bezier(.3,.7,.2,1)}
        .lab-liquid-full{transform:translateY(2px);animation:lab-wave 1.6s ease-in-out infinite alternate}
        @keyframes lab-wave{from{transform:translate(-6px,2px)}to{transform:translate(0,2px)}}
        @media (prefers-reduced-motion: reduce){.lab-shimmer,.lab-liquid,.lab-liquid-full{animation:none;transition:none}}
      `}</style>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Demo n={1} title="Search expand" note="A round search button grows into a field. Escape closes it.">
          <SearchExpand />
        </Demo>
        <Demo n={2} title="Skeleton handoff" note="A placeholder holds the space, then the real content fades in without the page jumping.">
          <SkeletonHandoff />
        </Demo>
        <Demo n={3} title="Tab pill glide" note="One highlight slides and resizes between tabs instead of jumping.">
          <TabPillGlide />
        </Demo>
        <Demo n={4} title="Toggle squash" note="The switch knob stretches while pressed, then settles.">
          <ToggleSquash />
        </Demo>
        <Demo n={5} title="Origin-aware menu" note="Each menu grows from the corner of its own button.">
          <OriginMenu />
        </Demo>
        <Demo n={6} title="Magnetic button" note="The button leans toward the pointer when it is near.">
          <MagneticButton />
        </Demo>
        <Demo n={7} title="Button to progress" note="The button turns into its own progress bar, then confirms.">
          <ButtonToProgress />
        </Demo>
        <Demo n={8} title="Velocity tilt" note="The card tilts with how fast the pointer moves and eases back.">
          <VelocityTilt />
        </Demo>
        <Demo n={9} title="Hold to confirm" note="For a risky action: hold the button until it fills. Works with the keyboard too.">
          <HoldToConfirm />
        </Demo>
        <Demo n={10} title="Liquid heart" note="The heart fills like a liquid when saved.">
          <LiquidHeart />
        </Demo>
      </div>
    </>
  );
}
