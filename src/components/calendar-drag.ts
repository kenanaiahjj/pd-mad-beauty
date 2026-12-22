"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { addDays } from "@/lib/demo/time";

export const PX = 1.35;
const SNAP = 15;
const HOLD = 300;
const EDGE = 48;

type Drag = { bookingId: string; lineId: string; pointer: number; touch: boolean; x: number; y: number; grabX: number; grabY: number; width: number; height: number; lifted: boolean };
export type Target = { staffId: string; start: number };

/**
 * Picks up a calendar block and follows the pointer. A mouse lifts it after a few pixels, a finger after a short
 * hold, so scrolling still works. Holding it over the day arrows (data-day-step) turns the page.
 */
export function useCalendarDrag({ from, day, setDay, onDrop }: { from: number; day: string; setDay: (day: string) => void; onDrop: (drag: { bookingId: string; lineId: string }, target: Target) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const at = useRef({ x: 0, y: 0 });
  const turning = useRef({ step: 0, since: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [target, setTarget] = useState<Target | null>(null);

  function press(e: React.PointerEvent<HTMLElement>, bookingId: string, lineId: string) {
    if (e.button !== 0 || !e.isPrimary || drag) return;
    const r = e.currentTarget.getBoundingClientRect();
    at.current = { x: e.clientX, y: e.clientY };
    setDrag({ bookingId, lineId, pointer: e.pointerId, touch: e.pointerType === "touch", x: e.clientX, y: e.clientY, grabX: e.clientX - r.left, grabY: e.clientY - r.top, width: r.width, height: r.height, lifted: false });
  }

  function stop() {
    setDrag(null);
    setTarget(null);
  }

  function lift() {
    if (!drag || drag.lifted) return;
    if (drag.touch) navigator.vibrate?.(10);
    setDrag({ ...drag, lifted: true });
  }

  function locate(): Target | null {
    const box = scroller.current;
    if (!box || !drag) return null;
    const { x, y } = at.current;
    const r = box.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    for (const col of box.querySelectorAll<HTMLElement>("[data-staff]")) {
      const c = col.getBoundingClientRect();
      if (x >= c.left && x < c.right) return { staffId: col.dataset.staff!, start: from + Math.max(0, Math.round((y - drag.grabY - c.top) / PX / SNAP) * SNAP) };
    }
    return null;
  }

  const onFrame = useEffectEvent((time: number) => {
    if (!drag?.lifted) return;
    const { x, y } = at.current;
    if (ghost.current) ghost.current.style.transform = `translate(${x - drag.grabX}px, ${y - drag.grabY}px)`;

    const box = scroller.current;
    if (box) {
      const r = box.getBoundingClientRect();
      const top = Math.max(r.top, 0);
      const bottom = Math.min(r.bottom, innerHeight);
      const right = Math.min(r.right, innerWidth);
      if (x > r.left && x < right && y > top && y < bottom) {
        const pull = (near: number) => Math.max(0, 1 - near / EDGE) * 14;
        // The names and the hours stay in place, so the edge starts after them
        box.scrollBy(pull(right - x) - pull(Math.max(0, x - r.left - 76)), pull(bottom - y) - pull(Math.max(0, y - top - 56)));
      }
    }

    const step = Number(document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-day-step]")?.dataset.dayStep ?? 0);
    if (step !== turning.current.step) turning.current = { step, since: time };
    else if (step && time - turning.current.since > 600) {
      turning.current.since = time;
      setDay(addDays(day, step));
    }

    const next = locate();
    if (next?.staffId !== target?.staffId || next?.start !== target?.start) setTarget(next);
  });

  const onMove = useEffectEvent((e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    at.current = { x: e.clientX, y: e.clientY };
    if (drag.lifted) return;
    const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    if (drag.touch) {
      if (far > 10) stop();
    } else if (far > 5) lift();
  });

  const onUp = useEffectEvent((e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    at.current = { x: e.clientX, y: e.clientY };
    const dropped = drag.lifted ? locate() : null;
    if (drag.lifted) {
      // The browser still sends a click after a drag. It must not open the visit.
      const swallow = (click: MouseEvent) => { click.stopPropagation(); click.preventDefault(); };
      window.addEventListener("click", swallow, { capture: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    }
    stop();
    if (dropped) onDrop(drag, dropped);
  });

  const onCancel = useEffectEvent((e: PointerEvent) => { if (e.pointerId === drag?.pointer) stop(); });
  const onKey = useEffectEvent((e: KeyboardEvent) => { if (e.key === "Escape") stop(); });
  const onHold = useEffectEvent(lift);
  const onTouchMove = useEffectEvent((e: TouchEvent) => { if (drag?.lifted) e.preventDefault(); });

  // Safari only lets a touch be held back by a listener that was there before the touch began
  useEffect(() => {
    const box = scroller.current;
    const move = (e: TouchEvent) => onTouchMove(e);
    box?.addEventListener("touchmove", move, { passive: false });
    return () => box?.removeEventListener("touchmove", move);
  }, []);

  const lineId = drag?.lineId;
  const touch = drag?.touch;
  useEffect(() => {
    if (!lineId) return;
    const move = (e: PointerEvent) => onMove(e);
    const up = (e: PointerEvent) => onUp(e);
    const cancel = (e: PointerEvent) => onCancel(e);
    const key = (e: KeyboardEvent) => onKey(e);
    const hold = touch ? setTimeout(() => onHold(), HOLD) : undefined;
    let frame = requestAnimationFrame(function tick(time) {
      onFrame(time);
      frame = requestAnimationFrame(tick);
    });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(hold);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
    };
  }, [lineId, touch]);

  return { scroller, ghost, press, drag: drag?.lifted ? drag : null, held: !!drag, target };
}
