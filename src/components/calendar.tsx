"use client";

import { ChevronLeft, ChevronRight, CircleHelp, Link2, Plus } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { PX, useCalendarDrag, type Target } from "@/components/calendar-drag";
import { NeedsMoving } from "@/components/needs-moving";
import { DateInput } from "@/components/date-input";
import { FEE, STATUS } from "@/components/booking-status";
import { usePanels } from "@/components/panels";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { awayWhy, dropProblem, getBooking, getCustomer, getLounge, getService, getStaff, hasLeft, hoursOn, isFree, linesAfter, moveVisit, readyToPay, shiftOn, staffFor } from "@/lib/demo/rules";
import { deskLounge, setDeskLounge } from "@/lib/desk-lounge";
import { useDemo } from "@/lib/demo/store";
import { addDays, clock, dateLabel, minuteOf, toMs } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

/** Visits where two or more staff work at the same time: V1, V2 and so on. */
function linked(bookings: Booking[]) {
  const ids = bookings
    .filter((b) => b.lines.some((x, i) => b.lines.some((y, j) => i !== j && x.staffId !== y.staffId && x.start < y.start + y.minutes && y.start < x.start + x.minutes)))
    .map((b) => b.id);
  return new Map(ids.map((id, i) => [id, `V${i + 1}`]));
}

type Plan = Target & { bookingId: string; lineId: string; day: string };

const canMove = (b: Booking) => b.status === "confirmed" || b.status === "pending_review";

function annotation(b: Booking) {
  const channel = { app: "App", walk_in: "Walk-in", phone: "Phone", messenger: "Messenger", staff: "Staff" }[b.via];
  return `${channel} · ${b.feeStatus === "due" ? "Fee due" : FEE[b.feeStatus]}`;
}

function look(b: Booking) {
  if (b.status === "pending_fee" || b.status === "pending_review") return "border-dashed border-warn-foreground/60 bg-warn";
  if (b.status === "completed") return "bg-secondary text-muted-foreground";
  if (b.status === "no_show") return "bg-bad text-bad-foreground";
  // In the lounge now is tinted, still to come is white
  if (b.status === "checked_in") return "border-primary/25 bg-accent";
  return "border-border bg-card shadow-(--shadow-soft)";
}

/** With more columns than this, people who are off all day are left out until asked for. */
const WIDE = 8;

/** `top` goes above the filters and gets the chosen lounge, or nothing for all of them. */
export function Calendar({ top }: { top?: (loungeId: string) => React.ReactNode }) {
  const { state: s, now } = useDemo();
  const [day, setDay] = useState(s.day);
  const [lounge, setLounge] = useState(() => deskLounge(s.lounges.map((l) => l.id)));
  const [person, setPerson] = useState("");
  const { show, busy } = usePanels();
  const [hover, setHover] = useState<Target | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [help, setHelp] = useState(false);
  const [withIdle, setWithIdle] = useState(false);

  const shown = s.bookings.filter((b) => b.day === day && b.status !== "cancelled");
  const marks = linked(shown);
  // Someone who left keeps a column on days they still have visits
  const placed = (x: { loungeId: string }) => s.lounges.findIndex((l) => l.id === x.loungeId);
  // Someone from another lounge who comes over, or who moved and still did that day's visits at the old one
  const didHere = (id: string) => shown.some((b) => b.lines.some((l) => l.staffId === id && (b.loungeId === lounge || getService(s, l.serviceId).loungeId === lounge)));
  const everyone = s.staff.filter((x) => (!lounge || x.loungeId === lounge || didHere(x.id)) && (!person || x.id === person) && (!hasLeft(x, day) || shown.some((b) => b.lines.some((l) => l.staffId === x.id)))).sort((a, b) => placed(a) - placed(b));
  // The longest day of the week, so the grid keeps its height as days change. A visit outside new hours still shows.
  const opening = s.lounges.flatMap((l) => [l, ...Object.values(l.otherHours)]);
  const shifts = s.staff.flatMap((x) => [x, ...Object.values(x.otherShifts)]);
  const lines = shown.flatMap((b) => b.lines);
  const from = Math.min(...opening.map((h) => h.opens), ...shifts.map((x) => x.starts), ...lines.map((l) => Math.floor(l.start / 60) * 60));
  const to = Math.max(...opening.map((h) => h.closes), ...shifts.map((x) => x.ends), ...lines.map((l) => l.start + l.minutes));
  const marksAt = Array.from({ length: Math.ceil((to - from) / 60) + 1 }, (_, i) => from + i * 60).filter((m) => m <= to);
  const height = (to - from) * PX;
  const minute = minuteOf(now);

  const { scroller, ghost, press, drag, held, target } = useCalendarDrag({
    from, day, setDay,
    onDrop({ bookingId, lineId }, { staffId, start }) {
      const b = getBooking(s, bookingId);
      const line = b.lines.find((l) => l.id === lineId)!;
      const sameTime = b.day === day && line.start === start;
      if (sameTime && line.staffId === staffId) return;
      const problem = dropProblem(s, now, bookingId, lineId, day, start, staffId);
      if (problem) toast.error(problem);
      else if (sameTime) act((st, at) => moveVisit(st, at, bookingId, lineId, day, start, staffId), `${getService(s, line.serviceId).name} is now with ${getStaff(s, staffId).name}`, (st, at) => moveVisit(st, at, bookingId, lineId, day, start, line.staffId));
      else setPlan({ bookingId, lineId, day, start, staffId });
    },
  });

  // Where the visit would land: under the pointer, or waiting for a yes
  const landing: Plan | null = drag ? target && { ...target, day, bookingId: drag.bookingId, lineId: drag.lineId } : plan;
  const landingLines = landing?.day === day ? linesAfter(getBooking(s, landing.bookingId), landing.lineId, landing.start, landing.staffId) : [];
  const problem = drag && landing ? dropProblem(s, now, landing.bookingId, landing.lineId, day, landing.start, landing.staffId) : "";
  const moving = drag && getBooking(s, drag.bookingId);
  const movingLine = moving?.lines.find((l) => l.id === drag!.lineId);
  // Whoever holds the visit being dragged keeps their column too, or the browser would drop the touch
  const needed = new Set([...shown, ...(moving ? [moving] : [])].flatMap((b) => b.lines.map((l) => l.staffId)));
  const idle = everyone.length > WIDE ? everyone.filter((x) => awayWhy(s, x, day) && !needed.has(x.id)) : [];
  const staff = withIdle || idle.length === everyone.length ? everyone : everyone.filter((x) => !idle.includes(x));
  const able = movingLine ? staffFor(s, movingLine.serviceId).map((x) => x.id) : null;
  // The block being held stays on the page while the day changes, or the browser would drop the touch
  const drawn = moving && moving.day !== day ? [...shown, moving] : shown;

  /** The empty half hour under the pointer, if it can still be booked. */
  function slotAt(e: React.MouseEvent<HTMLElement>, staffId: string): Target | null {
    if (e.target !== e.currentTarget || held) return null;
    let start = from + Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / PX / 30) * 30;
    if (day === s.day && start <= minute && start + 30 > minute) start = Math.ceil((minute + 1) / 5) * 5;
    return toMs(day, start) > now && isFree(s, now, staffId, day, start, 15, 0) ? { staffId, start } : null;
  }

  const showNow = () => scroller.current?.scrollTo({ top: Math.max(0, (minute - from) * PX - 120) });
  const onOpen = useEffectEvent(showNow);
  useEffect(() => { onOpen(); }, []);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && plan) return setPlan(null);
    if (e.metaKey || e.ctrlKey || e.altKey || busy || held) return;
    if ((e.target as Element).closest?.("input, textarea, select, [contenteditable], [role=dialog], [role=listbox], [role=combobox]")) return;
    const key = e.key.toLowerCase();
    if (key === "t") setDay(s.day);
    else if (key === "j") setDay(addDays(day, 1));
    else if (key === "k") setDay(addDays(day, -1));
    else if (key === "n") { e.preventDefault(); show({ kind: "booking", slot: { staffId: person, day: day < s.day ? s.day : day, start: -1 } }); }
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  function chooseLounge(id: string) {
    setLounge(id);
    setPerson("");
    setDeskLounge(id);
  }

  return (
    <>
      {top?.(lounge)}
      <div className="flex flex-wrap items-center gap-2 pb-3">
        <div className="flex w-full items-center gap-1 sm:w-auto [&>span]:grow">
          <Button variant="outline" size="icon" aria-label="Previous day" title="Previous day (K)" data-day-step={-1} className={cn(drag && "ring-2 ring-primary/40")} onClick={() => setDay(addDays(day, -1))}><ChevronLeft /></Button>
          <DateInput aria-label="Day shown" value={day} text={dateLabel(day)} onChange={(e) => e.target.value && setDay(e.target.value)} className="h-11 rounded-full bg-card px-4 text-[15px] sm:w-40" />
          <Button variant="outline" size="icon" aria-label="Next day" title="Next day (J)" data-day-step={1} className={cn(drag && "ring-2 ring-primary/40")} onClick={() => setDay(addDays(day, 1))}><ChevronRight /></Button>
          <Button variant="outline" className="h-11" title="Today (T)" onClick={() => { setDay(s.day); showNow(); }}>Today</Button>
        </div>
        <SelectField compact label="Lounge" className="min-w-28 flex-1 sm:max-w-44" value={lounge} onChange={chooseLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
        <SelectField compact label="Staff" className="min-w-28 flex-1 sm:max-w-44" value={person} onChange={setPerson} options={[{ value: "", label: "All staff" }, ...s.staff.filter((x) => (!lounge || x.loungeId === lounge) && (!hasLeft(x, s.day) || x.id === person)).map((x) => ({ value: x.id, label: x.name }))]} />
        {idle.length > 0 && idle.length < everyone.length && <Button variant="ghost" className="h-11 text-muted-foreground" aria-pressed={withIdle} onClick={() => setWithIdle(!withIdle)}>{withIdle ? "Hide" : "Show"} {idle.length} off</Button>}
        <Button variant="ghost" size="icon" aria-label="How the calendar works" title="How the calendar works" aria-expanded={help} aria-controls="calendar-help" onClick={() => setHelp(!help)} className="sm:ml-auto"><CircleHelp /></Button>
      </div>
      <p id="calendar-help" hidden={!help} className="px-1 pb-3 text-sm text-muted-foreground">
        <span className="pointer-coarse:hidden">Drag a visit to move it, or click an empty time to book. </span>
        <span className="hidden pointer-coarse:inline">Hold a visit, then drag to move it. Tap an empty time to book. </span>
        White is still to come, pink is here now, grey is done, yellow is pending. Blocks with the same number, like V1, are one visit with two staff.
        <span className="pointer-coarse:hidden"> Keys: T today, J next day, K previous day, N new booking.</span>
      </p>
      <NeedsMoving loungeId={lounge} />
      {staff.length > 0 && !drawn.some((b) => b.lines.some((l) => staff.some((x) => x.id === l.staffId))) && <p role="status" className="px-1 pb-3 font-medium">No bookings on this day{shown.length > 0 && (person ? ` for ${getStaff(s, person).name}` : ` at ${getLounge(s, lounge).name}`)}.</p>}
      {!staff.length && <p role="status" className="rounded-3xl bg-card px-5 py-8 text-center text-muted-foreground">No staff at {lounge ? getLounge(s, lounge).name : "any lounge"} yet. A manager adds them in Staff schedules.</p>}
      <div ref={scroller} className={cn("isolate max-h-[calc(100dvh-7rem)] overflow-auto overscroll-x-contain rounded-3xl bg-card pr-3 pb-4 sm:pr-4", !staff.length && "hidden", drag && "cursor-grabbing select-none")} tabIndex={0} role="region" aria-label="Day calendar">
        <div className="grid" style={{ gridTemplateColumns: `84px repeat(${staff.length}, minmax(140px, 1fr))` }}>
          <span className="sticky -top-0.5 left-0 z-40 bg-card" />
          {staff.map((x) => {
            const l = s.lounges.find((y) => y.id === x.loungeId)!;
            return (
              <div key={x.id} className="sticky -top-0.5 z-30 bg-card px-1 pt-4 pb-3">
                <p className="truncate font-medium">{x.name}</p>
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><span className="size-2 shrink-0 rounded-full" style={{ background: l.color }} /><span className="truncate">{l.name}</span></p>
              </div>
            );
          })}
          <div className="sticky left-0 z-20 bg-card" style={{ height }} aria-hidden="true">
            {marksAt.filter((m) => day !== s.day || Math.abs(m - minute) > 12).map((m) => <span key={m} className="absolute left-3 -translate-y-1/2 text-[13px] text-muted-foreground tabular-nums first:translate-y-0" style={{ top: (m - from) * PX }}>{clock(m)}</span>)}
            {day === s.day && minute >= from && minute <= to && <span className="absolute left-2 -translate-y-1/2 rounded-full bg-primary px-2 py-1 text-xs leading-none font-medium text-primary-foreground tabular-nums ring-2 ring-card" style={{ top: (minute - from) * PX }}>{clock(minute)}</span>}
          </div>
          {staff.map((x) => {
            const off = awayWhy(s, x, day);
            const shift = shiftOn(x, day);
            const hours = hoursOn(getLounge(s, x.loungeId), day);
            // Shaded when the lounge is shut or the person isn't in
            const begins = Math.max(shift?.starts ?? from, hours?.opens ?? from);
            const ends = Math.min(shift?.ends ?? to, hours?.closes ?? to);
            return (
              // Keyboard users book with the New booking button or N
              <div
                key={x.id}
                data-staff={x.id}
                className="relative border-l"
                style={{ height }}
                onPointerMove={(e) => {
                  if (e.pointerType !== "mouse") return;
                  const next = slotAt(e, x.id);
                  if (next?.start !== hover?.start || next?.staffId !== hover?.staffId) setHover(next);
                }}
                onPointerLeave={() => setHover(null)}
                onClick={(e) => { const free = slotAt(e, x.id); if (free) { setHover(null); setPlan(null); show({ kind: "booking", slot: { ...free, day } }); } }}
              >
                {marksAt.map((m) => <span key={m} className="pointer-events-none absolute inset-x-0 border-t" style={{ top: (m - from) * PX }} />)}
                {off || !shift ? (
                  <p className="pointer-events-none absolute inset-0 grid place-items-center bg-muted/80 text-sm text-muted-foreground">{off}</p>
                ) : (
                  <>
                    <span className="pointer-events-none absolute inset-x-0 top-0 bg-muted/80" style={{ height: Math.max(0, begins - from) * PX }} />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-muted/80" style={{ height: Math.max(0, to - ends) * PX }} />
                    <p className="pointer-events-none absolute inset-x-0 grid place-items-center bg-muted/80 text-[13px] text-muted-foreground" style={{ top: (shift.breakStarts - from) * PX, height: (shift.breakEnds - shift.breakStarts) * PX }}>Break</p>
                  </>
                )}
                {able && !able.includes(x.id) && <span className="pointer-events-none absolute inset-0 z-10 bg-card/75" />}
                {hover?.staffId === x.id && !held && (
                  <span className="pointer-events-none absolute inset-x-1 flex items-center gap-1 rounded-xl bg-hover px-2.5 text-xs font-medium text-accent-foreground" style={{ top: (hover.start - from) * PX + 1, height: 30 * PX - 2 }}><Plus className="size-3.5" />{clock(hover.start)}</span>
                )}
                {drawn.flatMap((b) =>
                  b.lines.filter((l) => l.staffId === x.id).map((l) => {
                    const mark = marks.has(b.id) && <span className="flex shrink-0 items-center gap-0.5 text-xs font-normal text-muted-foreground"><Link2 aria-hidden className="size-3" />{marks.get(b.id)}</span>;
                    return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => show({ kind: "visit", id: b.id })}
                      onPointerDown={canMove(b) ? (e) => { setPlan(null); setHover(null); press(e, b.id, l.id); } : undefined}
                      onContextMenu={(e) => { if (held) e.preventDefault(); }}
                      title={[getCustomer(s, b.customerId).name, getService(s, l.serviceId).name, `${clock(l.start)} to ${clock(l.start + l.minutes)}`, STATUS[b.status].label, marks.has(b.id) && `${marks.get(b.id)}, together with ${[...new Set(b.lines.filter((o) => o.staffId !== x.id).map((o) => getStaff(s, o.staffId).name))].join(" and ")}`].filter(Boolean).join("\n")}
                      aria-label={`${getCustomer(s, b.customerId).name}, ${getService(s, l.serviceId).name}${b.loungeId === x.loungeId ? "" : ` at ${getLounge(s, b.loungeId).name}`}, ${clock(l.start)}, ${readyToPay(b) ? "Ready to pay" : STATUS[b.status].label}, ${annotation(b)}`}
                      className={cn(
                        "absolute inset-x-1 z-10 flex cursor-pointer flex-col items-stretch overflow-hidden rounded-xl border focus-visible:z-20 px-2.5 py-1.5 text-left text-[13px] leading-4 select-none [-webkit-touch-callout:none]",
                        look(b),
                        l.minutes < 60 && "justify-center py-0",
                        l.minutes < 40 && "text-xs leading-[15px]",
                        canMove(b) && "cursor-grab hover:border-primary/60",
                        landing?.bookingId === b.id && "opacity-40",
                        b.day !== day && "pointer-events-none opacity-0",
                      )}
                      style={{ top: (l.start - from) * PX + 1, height: l.minutes * PX - 2 }}
                    >
                      <span className={cn("flex justify-between gap-1 font-medium", l.minutes >= 40 && "pb-px text-sm leading-[18px]")}><span className="truncate">{getCustomer(s, b.customerId).name}</span>{l.minutes < 40 && mark}</span>
                      <span className="block truncate">{b.loungeId !== x.loungeId && `At ${getLounge(s, b.loungeId).short} · `}{getService(s, l.serviceId).name}{l.minutes < 40 && ` · ${annotation(b)}`}</span>
                      {l.minutes >= 40 && <span className="flex justify-between gap-1"><span className={cn("truncate", b.feeStatus !== "none" && "font-medium")}>{annotation(b)}</span>{mark}</span>}
                      {l.minutes >= 60 && <span className="block truncate">{readyToPay(b) ? "Ready to pay" : STATUS[b.status].label}</span>}
                    </button>
                    );
                  }),
                )}
                {landingLines.filter((l) => l.staffId === x.id).map((l) => (
                  <span key={l.id} className={cn("pointer-events-none absolute inset-x-1 z-20 rounded-xl border-2 px-2 py-1 text-xs font-medium", problem ? "border-bad-foreground bg-bad/80 text-bad-foreground" : "border-primary bg-accent/80 text-accent-foreground")} style={{ top: (l.start - from) * PX, height: l.minutes * PX }}>{clock(l.start)}</span>
                ))}
                {day === s.day && minute >= from && minute <= to && <span className="pointer-events-none absolute inset-x-0 border-t border-primary" style={{ top: (minute - from) * PX }} />}
              </div>
            );
          })}
        </div>
      </div>

      {drag && moving && movingLine && (
        <div ref={ghost} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-50" style={{ width: drag.width, transform: `translate(${drag.x - drag.grabX}px, ${drag.y - drag.grabY}px)` }}>
          <div className={cn("overflow-hidden rounded-xl border px-2.5 py-1.5 text-xs leading-tight shadow-(--shadow-float)", look(moving))} style={{ height: drag.height }}>
            <span className="block truncate text-[13px] font-medium">{getCustomer(s, moving.customerId).name}</span>
            <span className="block truncate">{getService(s, movingLine.serviceId).name}</span>
          </div>
          {/* Above the block, where a finger doesn't cover it */}
          <p className={cn("absolute bottom-full left-0 mb-2 w-max max-w-60 rounded-full px-3 py-1.5 text-xs font-medium shadow-(--shadow-float)", problem ? "bg-bad text-bad-foreground" : "bg-foreground text-background")}>
            {problem || (target ? `${day === s.day ? "" : `${dateLabel(day)}, `}${clock(target.start)}, ${getStaff(s, target.staffId).name}` : "Let go to cancel")}
          </p>
        </div>
      )}

      {plan && <Confirm key={`${plan.bookingId}${plan.day}${plan.start}${plan.staffId}`} plan={plan} onClose={() => setPlan(null)} />}

    </>
  );
}

/** Moving a visit messages the customer, so a slip of the hand needs a yes first. */
function Confirm({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { state: s } = useDemo();
  const b = getBooking(s, plan.bookingId);
  return (
    <div role="group" aria-label="Move visit" className="fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl flex-wrap items-center justify-end gap-x-4 gap-y-3 rounded-3xl bg-popover p-4 pl-6 shadow-(--shadow-float) transition-[transform,opacity] duration-200 ease-out starting:translate-y-4 starting:opacity-0 motion-reduce:starting:translate-y-0">
      <p className="min-w-0 grow basis-64">
        <span className="block font-medium">Move {getCustomer(s, b.customerId).name} to {dateLabel(plan.day)}, {clock(plan.start)}, with {getStaff(s, plan.staffId).name}?</span>
        <span className="block text-sm text-muted-foreground">{b.lines.length > 1 && `All ${b.lines.length} services move together. `}The customer gets a message.</span>
      </p>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button autoFocus onClick={() => { act((st, at) => moveVisit(st, at, plan.bookingId, plan.lineId, plan.day, plan.start, plan.staffId), "Visit moved"); onClose(); }}>Move visit</Button>
      </div>
    </div>
  );
}
