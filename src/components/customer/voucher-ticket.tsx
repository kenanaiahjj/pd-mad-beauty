"use client";

import { useLayoutEffect, useRef } from "react";
import { Logo } from "@/components/logo";
import { peso } from "@/lib/demo/rules";
import { cn } from "@/lib/utils";
import { lean, Swap } from "./motion";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The ticket as a small picture, for a list of vouchers. The amount is in the text beside it. */
export function MiniTicket({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("block -rotate-5 drop-shadow-[0_5px_7px_rgb(120_20_62/0.28)]", className)}>
      <span className="ticket-paper aura block aspect-[1.6] text-[#ffc3d2] [--notch:4px] [--petal:13px]">
        <span className="ticket-foil" />
        <span className="ticket-petals" />
        <Logo className="absolute top-1/2 left-[12%] w-[46%] -translate-y-1/2" />
        <span className="ticket-tear" />
      </span>
    </span>
  );
}

/** Vouchers whose entrance already played. Next.js runs effects again when a kept page comes back. */
const seen = new Set<string>();

/**
 * A voucher as a paper ticket, with a piece of frosted glass resting on its corner.
 * It leans toward the finger, foil and all, and the glass slides a little the other way.
 * With `enter` (the voucher's code), the ticket rises under the glass once, the glass slides off, and both keep floating.
 * Without `glass` it lies flat, for choosing an amount: only its light drifts, and only the number moves when that changes. The words around it say the same to screen readers.
 */
export function VoucherTicket({ value, label, glass = false, enter, className }: { value: number; label: string; glass?: boolean; enter?: string; className?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const foil = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!enter || seen.has(enter)) return;
    const box = stage.current!;
    const out = getComputedStyle(box).getPropertyValue("--curve-out").trim() || "ease-out";
    const slide = "cubic-bezier(0.6, 0, 0.14, 1)";
    // From its corner to the middle of the ticket
    const g = pane.current!;
    const x = box.offsetWidth / 2 - g.offsetLeft - g.offsetWidth / 2;
    const y = box.offsetHeight / 2 - g.offsetTop - g.offsetHeight / 2;
    const all = still()
      ? [box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" })]
      : [
          paper.current!.animate([{ opacity: 0, transform: "translateY(72px) rotate(10deg) scale(0.92)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: out, fill: "backwards" }),
          g.animate(
            [
              { opacity: 0, transform: `translate(${x}px, ${y + 72}px) rotate(-6deg) scale(1.35)`, easing: out },
              { opacity: 1, transform: `translate(${x}px, ${y}px) rotate(-6deg) scale(1.35)`, offset: 0.4, easing: slide },
              { opacity: 1, transform: "none" },
            ],
            { duration: 1500, fill: "backwards" },
          ),
          foil.current!.animate([{ transform: "translateX(-60%)" }, { transform: "translateX(45%)", offset: 0.7 }, { transform: "translateX(0)" }], { duration: 1500, delay: 500, easing: "ease-in-out", fill: "backwards" }),
        ];
    const buzz = setTimeout(() => navigator.vibrate?.(14), 1200);
    all.at(-1)!.onfinish = () => seen.add(enter);
    return () => {
      clearTimeout(buzz);
      for (const a of all) a.cancel();
    };
  }, [enter]);

  return (
    <div ref={stage} {...(glass && lean)} className={cn("ticket-stage relative touch-pan-y select-none", className)}>
      <div ref={paper} className={cn(glass && "ticket-shadow", enter && "drift")}>
        <div className={cn("ticket-paper @container aura aspect-[1.6] text-white", (enter || !glass) && "aura-alive", glass && "ticket-lean")}>
          <span aria-hidden="true" className="aura-glow" />
          <span ref={foil} aria-hidden="true" className={cn("absolute inset-0", (enter || !glass) && "drift-foil")}><span className="ticket-foil" /></span>
          <span aria-hidden="true" className="ticket-petals" />
          <Logo className="ticket-mark" />
          <span aria-hidden="true" className="ticket-tear" />
          <div className="absolute inset-x-[7cqw] bottom-[7cqw]">
            <p className="text-[max(13px,4.6cqw)] text-white/80">{label}</p>
            <p className="pt-[1cqw] font-heading text-[17cqw] leading-none font-medium tracking-[-0.03em] tabular-nums"><Swap roll value={value}><span className="aura-figure">{peso(value)}</span></Swap></p>
          </div>
        </div>
      </div>
      {glass && (
        <div ref={pane} aria-hidden="true" className={cn("absolute top-[-13%] right-[-5%] w-[42%]", enter && "drift-glass")}>
          <div className="ticket-glass"><Logo className="w-[52%]" /></div>
        </div>
      )}
    </div>
  );
}
