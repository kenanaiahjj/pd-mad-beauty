"use client"

import * as React from "react"
import { cn } from "cn"

// Same limits as the Vaul drawer: a flick closes at any distance, a slow pull after a quarter of the sheet.
const FLICK = 0.4 // px per ms
const FAR_ENOUGH = 0.25
const MAX_LIFT = 24

/**
 * The bar at the top of a bottom sheet, and the gesture it promises. Put it anywhere inside the element
 * marked data-sheet, which must rest at `translate: none`. A finger can pull from anywhere on the sheet once
 * its content is scrolled to the top; a mouse pulls the bar. Where the bar is hidden, nothing drags.
 */
export function SheetHandle({ onClose, className }: { onClose: () => void; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const close = React.useEffectEvent(onClose)

  React.useEffect(() => {
    const handle = ref.current!
    const sheet = handle.closest<HTMLElement>("[data-sheet]")!
    const backdrop = sheet.parentElement?.querySelector<HTMLElement>("[data-slot=dialog-overlay]")
    const stop = new AbortController()
    const on = { signal: stop.signal }

    let finger: number | null = null
    let from = { x: 0, y: 0 }
    let dragging = false
    let closing = false
    let base = 0
    let offset = 0
    let trail: { at: number; y: number }[] = []
    let tidy = 0

    function clear() {
      sheet.style.translate = sheet.style.transition = ""
      if (backdrop) backdrop.style.opacity = backdrop.style.transition = ""
    }

    /** Takes hold of the sheet where it is now, even halfway through sliding in or back. */
    function grab(y: number) {
      clearTimeout(tidy)
      const now = sheet.getBoundingClientRect().top
      sheet.style.transition = "none"
      sheet.style.translate = "none"
      base = now - sheet.getBoundingClientRect().top
      from.y = y
      dragging = true
      if (backdrop) backdrop.style.transition = "none"
    }

    function pull(y: number, at: number) {
      const moved = base + y - from.y
      // Above its resting place it gives a little, less the further it goes
      offset = moved < 0 ? -MAX_LIFT * (1 - MAX_LIFT / (MAX_LIFT - moved)) : moved
      sheet.style.translate = `0 ${offset}px`
      if (backdrop) backdrop.style.opacity = String(1 - Math.max(0, offset) / sheet.offsetHeight)
      trail = [...trail.filter((p) => at - p.at < 100), { at, y }]
    }

    function release(at: number, cancelled = false) {
      finger = null
      if (!dragging) return
      dragging = false
      const first = trail.find((p) => at - p.at < 100)
      const last = trail.at(-1)
      const speed = first && last && at > first.at ? (last.y - first.y) / (at - first.at) : 0
      trail = []
      const height = sheet.offsetHeight
      const leave = !cancelled && offset > 0 && (speed > FLICK || (speed > -0.1 && offset > height * FAR_ENOUGH))
      // The curve starts at about 2.25 times its average speed, so this carries on at the finger's pace
      const time = leave ? Math.min(250, Math.max(140, (2.25 * (height - offset)) / Math.max(speed, 0.01))) : 350
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches

      sheet.style.transition = still ? "" : `translate ${time}ms var(--curve-drawer)`
      // With less motion the sheet fades where it was let go
      if (!leave) sheet.style.translate = "none"
      else if (!still) sheet.style.translate = "0 100%"
      if (backdrop) {
        backdrop.style.transition = ""
        backdrop.style.opacity = leave ? "0" : "1"
      }
      closing = leave
      // By now a closed sheet is gone or resting below the screen. One that was kept open slides back up.
      tidy = window.setTimeout(() => {
        closing = false
        clear()
      }, time + 50)
      if (leave) close()
    }

    const visible = () => handle.getClientRects().length > 0

    /** Dragging down only pulls the sheet when there is nothing left to scroll up to. */
    function atTop(target: EventTarget | null) {
      for (let el = target as Element | null; el; el = el.parentElement) {
        if (el.scrollTop > 0) return false
        if (el === sheet) return true
      }
      return false
    }

    sheet.addEventListener(
      "touchstart",
      (e) => {
        // A second finger never takes over
        if (finger !== null || e.touches.length > 1 || closing || !visible()) return
        if ((e.target as Element).closest("input, textarea, select")) return
        finger = e.changedTouches[0].identifier
        from = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
      },
      { ...on, passive: true },
    )
    sheet.addEventListener(
      "touchmove",
      (e) => {
        const touch = [...e.changedTouches].find((t) => t.identifier === finger)
        if (!touch) return
        if (!dragging) {
          const x = touch.clientX - from.x
          const y = touch.clientY - from.y
          if (!x && !y) return
          // Decided on the first move, because a scroll that has begun can't be taken back
          if (y <= 0 || Math.abs(x) > y || !e.cancelable || !atTop(e.target)) {
            finger = null
            return
          }
          grab(touch.clientY)
        }
        e.preventDefault()
        pull(touch.clientY, e.timeStamp)
      },
      { ...on, passive: false },
    )
    const lift = (e: TouchEvent) => {
      if ([...e.changedTouches].some((t) => t.identifier === finger)) release(e.timeStamp, e.type === "touchcancel")
    }
    sheet.addEventListener("touchend", lift, on)
    sheet.addEventListener("touchcancel", lift, on)

    handle.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType === "touch" || e.button || closing) return
        handle.setPointerCapture(e.pointerId)
        grab(e.clientY)
        pull(e.clientY, e.timeStamp)
      },
      on,
    )
    handle.addEventListener("pointermove", (e) => dragging && e.pointerType !== "touch" && pull(e.clientY, e.timeStamp), on)
    handle.addEventListener("pointerup", (e) => e.pointerType !== "touch" && release(e.timeStamp), on)
    handle.addEventListener("pointercancel", (e) => e.pointerType !== "touch" && release(e.timeStamp, true), on)

    return () => {
      stop.abort()
      clearTimeout(tidy)
      clear()
    }
  }, [])

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn(
        "absolute left-1/2 z-10 h-1.25 w-9 -translate-x-1/2 cursor-grab rounded-full bg-[#d0cbc9] select-none before:absolute before:-inset-x-14 before:-top-2 before:-bottom-4 active:cursor-grabbing",
        className,
      )}
    />
  )
}
