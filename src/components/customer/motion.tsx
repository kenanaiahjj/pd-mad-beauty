"use client";

import { useLayoutEffect, useRef } from "react";

const POINTS = "mad-beauty-points-seen";

/**
 * When points have gone up since the customer last looked, the number counts up from there and the beam crosses the card.
 * Put `card` on the card and `figure` on the element holding only the number.
 * Give that element `points` in its key: this writes to its text, so React has to start a new one for a new number.
 */
export function usePointsArriving(customer: string, points: number, hidden: boolean) {
  const card = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const seen: Record<string, number> = JSON.parse(localStorage.getItem(POINTS) ?? "{}");
    const save = () => localStorage.setItem(POINTS, JSON.stringify({ ...seen, [customer]: points }));
    const from = seen[customer];
    const text = figure.current?.firstChild;
    if (from === undefined || points <= from || hidden || !text || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return save();
    const say = (n: number) => { text.nodeValue = n.toLocaleString("en-PH"); };
    const beam = card.current?.querySelector(".aura-beams")?.animate([{ opacity: 0, transform: "translateX(-55%)" }, { opacity: 1, transform: "none" }], { duration: 1300, delay: 250, easing: "cubic-bezier(0.3, 0, 0.1, 1)", fill: "backwards" });
    const start = performance.now() + 350;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / 1000));
      say(Math.round(from + (points - from) * (1 - (1 - p) ** 4)));
      if (p < 1) frame = requestAnimationFrame(tick);
      else save();
    };
    say(from);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      beam?.cancel();
      say(points);
    };
  }, [customer, points, hidden]);
  return { card, figure };
}

/** Plays one entrance, then hands the element back untouched. Movement is dropped for people who ask for less motion. */
export function enter(el: Element, from: { transform: string; filter?: string }, duration: number) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const easing = getComputedStyle(el).getPropertyValue("--curve-out").trim() || "ease-out";
  el.animate([still ? { opacity: 0 } : { opacity: 0, ...from }, {}], { duration, easing });
}

/** Sets --x and --y (-0.5 to 0.5) on the element while a finger or the mouse is on it. The CSS does the turning. */
export const lean = {
  onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    const at = (n: number) => String(Math.min(0.5, Math.max(-0.5, n - 0.5)));
    e.currentTarget.style.setProperty("--x", at((e.clientX - box.left) / box.width));
    e.currentTarget.style.setProperty("--y", at((e.clientY - box.top) / box.height));
  },
  onPointerLeave: level,
  onPointerCancel: level,
  onPointerUp(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") level(e);
  },
};

function level(e: React.PointerEvent<HTMLElement>) {
  e.currentTarget.style.removeProperty("--x");
  e.currentTarget.style.removeProperty("--y");
}

export type Turn = "forward" | "back";

export const turnFrom = (turn: Turn) => ({ transform: `translateX(${turn === "forward" ? 28 : -28}px)` });

/**
 * One step of a flow taking over from another: forward comes in from the right, back from the left.
 * Attach the ref to the page. Its direct children move one by one, because moving the page itself would
 * carry the fixed bottom button with it. Children marked data-still (back button, Dock) stay put.
 * Next.js keeps visited pages and runs their effects again on return, so the last step is remembered.
 */
export function useStepIn<T extends HTMLElement>(step: string, turn?: Turn) {
  const ref = useRef<T>(null);
  const shown = useRef<string>(undefined);
  useLayoutEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    if (!turn || !ref.current) return;
    for (const el of ref.current.children) if (!el.hasAttribute("data-still")) enter(el, turnFrom(turn), 260);
  }, [step, turn]);
  return ref;
}

/** A value that changes in place. The new one settles in through a slight blur; nothing plays on first show.
 *  `roll` is for a large number: it comes from below when it goes up and from above when it goes down. */
export function Swap({ value, roll = false, className, children }: { value: string | number | boolean; roll?: boolean; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  useLayoutEffect(() => {
    if (last.current === value) return;
    const up = value > last.current;
    last.current = value;
    if (roll) enter(ref.current!, { transform: `translateY(${up ? 45 : -45}%)`, filter: "blur(6px)" }, 380);
    else enter(ref.current!, { transform: "translateY(6px)", filter: "blur(3px)" }, 200);
  }, [value, roll]);
  return <span ref={ref} className={className ?? "inline-block"}>{children}</span>;
}
