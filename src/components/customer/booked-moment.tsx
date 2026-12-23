"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Silk } from "./silk";

const SEEN = "mad-beauty-booked-seen";
const HOLD = 1000;
const FOLD = 800;
const LANDED = HOLD + FOLD;
const END = LANDED + 1150;
const FOLDING = "cubic-bezier(0.72, 0, 0.16, 1)";

const seen = () => (sessionStorage.getItem(SEEN) ?? "").split(",");

/** True until the moment has played for this booking. Opening the page again, or asking for less motion, goes straight to the card. */
export function useMoment(id: string, happy: boolean) {
  const [play] = useState(() => happy && !seen().includes(id) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [done, setDone] = useState(!play);
  function finish() {
    sessionStorage.setItem(SEEN, [...seen(), id].slice(-20).join(","));
    setDone(true);
  }
  return { play, playing: !done, finish };
}

/**
 * The welcome screen's silk fills the page, says the good news, then folds down into the appointment card.
 * The tick is the card's own: it starts in the middle and travels to the card's corner.
 * It looks for data-card, data-stamp and data-glint inside the page. A tap skips it.
 */
export function BookedMoment({ words, onDone }: { words: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });

  useLayoutEffect(() => {
    const veil = ref.current!;
    const page = veil.parentElement!;
    const card = page.querySelector<HTMLElement>("[data-card]")!;
    const stamp = page.querySelector<HTMLElement>("[data-stamp]")!;
    const glint = page.querySelector<HTMLElement>("[data-glint]")!;
    const tick = stamp.querySelector("path")!;
    const out = getComputedStyle(veil).getPropertyValue("--curve-out").trim() || "ease-out";

    // Next.js scrolls to the top after this runs, so measure as if it already had
    const v = veil.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const m = stamp.getBoundingClientRect();
    const top = c.top + scrollY;
    const left = c.left - v.left;
    const folded = `inset(${top}px ${v.width - left - c.width}px ${v.height - top - c.height}px ${left}px round 34px)`;
    const middle = `translate(${v.left + v.width / 2 - m.left - m.width / 2}px, ${v.height * 0.4 - m.top - scrollY - m.height / 2}px)`;
    const line = tick.getTotalLength();

    const all = [
      veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out", fill: "backwards" }),
      veil.animate([{ clipPath: "inset(0px 0px 0px 0px round 0px)" }, { clipPath: folded }], { duration: FOLD, delay: HOLD, easing: FOLDING, fill: "both" }),
      veil.firstElementChild!.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: 280, easing: out, fill: "backwards" }),
      veil.firstElementChild!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, delay: HOLD - 40, easing: "ease-out", fill: "forwards" }),
      stamp.animate(
        [
          { opacity: 0, transform: `${middle} scale(1.2)`, easing: out },
          { opacity: 1, transform: `${middle} scale(1.6)`, offset: 340 / LANDED },
          { opacity: 1, transform: `${middle} scale(1.6)`, offset: HOLD / LANDED, easing: FOLDING },
          { opacity: 1, transform: "none" },
        ],
        { duration: LANDED, fill: "backwards" },
      ),
      tick.animate([{ strokeDasharray: line, strokeDashoffset: line }, { strokeDasharray: line, strokeDashoffset: 0 }], { duration: 380, delay: 240, easing: out, fill: "backwards" }),
      card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: LANDED - 120, easing: "ease-out", fill: "backwards" }),
      glint.animate([{ opacity: 1, transform: "translateX(-20%) rotate(14deg)" }, { opacity: 1, transform: "translateX(420%) rotate(14deg)" }], { duration: 900, delay: LANDED + 200, easing: "ease-in-out" }),
    ];
    const buzz = setTimeout(() => navigator.vibrate?.(14), LANDED);
    const end = setTimeout(() => done.current(), END);
    return () => {
      clearTimeout(buzz);
      clearTimeout(end);
      for (const a of all) a.cancel();
    };
  }, []);

  return (
    // The h1 underneath says the same thing to screen readers
    <div ref={ref} aria-hidden="true" onPointerDown={() => onDone()} className="aurora fixed! inset-y-0 left-1/2 z-20 w-full max-w-[430px] -translate-x-1/2 touch-none text-center text-white">
      <p className="absolute inset-x-6 top-[40%] pt-18 font-heading text-[clamp(1.75rem,8.4vw,2.25rem)] leading-[1.08] font-medium tracking-[-0.03em] text-balance">{words}</p>
      <Silk className="absolute inset-0 -z-10 size-full transition-opacity duration-300" />
    </div>
  );
}
