"use client";

import { useLayoutEffect, useRef } from "react";

/** Plays one entrance, then hands the element back untouched. Movement is dropped for people who ask for less motion. */
export function enter(el: Element, from: { transform: string; filter?: string }, duration: number) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const easing = getComputedStyle(el).getPropertyValue("--curve-out").trim() || "ease-out";
  el.animate([still ? { opacity: 0 } : { opacity: 0, ...from }, {}], { duration, easing });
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

/** A value that changes in place. The new one settles in through a slight blur; nothing plays on first show. */
export function Swap({ value, className, children }: { value: string | number | boolean; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  useLayoutEffect(() => {
    if (last.current === value) return;
    last.current = value;
    enter(ref.current!, { transform: "translateY(6px)", filter: "blur(3px)" }, 200);
  }, [value]);
  return <span ref={ref} className={className ?? "inline-block"}>{children}</span>;
}
