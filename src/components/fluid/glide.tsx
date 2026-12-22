"use client";

import { motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { FluidHoverHighlight } from "@/components/fluid/fluid-hover-highlight";
import { spring } from "@/components/fluid/lib/springs";
import { useFluidHover } from "@/components/fluid/lib/use-fluid-hover";
import { cn } from "@/lib/utils";

/**
 * One highlight for a whole list. It glides to the item under the pointer, and a
 * second one springs to the item marked `aria-current` or `aria-pressed`.
 * Mark each item with `data-glide`.
 */
export function Glide({ axis = "y", marked, radius = "rounded-[20px]", markClassName, className, children }: { axis?: "x" | "y" | "xy"; /** Which item is chosen, by position. */ marked?: number; radius?: string; markClassName?: string; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const known = useRef<HTMLElement[]>([]);
  const still = useReducedMotion();
  const hover = useFluidHover(box, { axis, gapClick: false, followScroll: true });
  const { registerItem, itemRects, activeIndex, isMeasured, handlers } = hover;

  useLayoutEffect(() => {
    const items = Array.from(box.current?.querySelectorAll<HTMLElement>("[data-glide]") ?? []);
    const old = known.current;
    if (items.length === old.length && items.every((el, i) => el === old[i])) return;
    old.forEach((_, i) => registerItem(i, null));
    items.forEach((el, i) => registerItem(i, el));
    known.current = items;
  });

  const mark = isMeasured && marked !== undefined && marked >= 0 ? itemRects[marked] : undefined;
  return (
    <div ref={box} className={cn("relative isolate", className)} onMouseEnter={handlers.onMouseEnter} onMouseMove={handlers.onMouseMove} onMouseLeave={handlers.onMouseLeave}>
      {children}
      {mark && (
        <motion.div
          aria-hidden="true"
          className={cn("pointer-events-none absolute top-0 left-0 -z-10", radius, markClassName)}
          initial={false}
          animate={{ x: mark.left, y: mark.top, width: mark.width, height: mark.height }}
          transition={still ? { duration: 0 } : spring.slow}
        />
      )}
      <FluidHoverHighlight hover={hover} hidden={activeIndex === marked} className={cn("-z-10", radius)} />
    </div>
  );
}
