"use client";

import { CalendarDays, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Choices } from "@/components/fluid/choices";
import { AllergyBadge } from "@/components/allergy-badge";
import { Nothing } from "@/components/app-shell";
import { Line } from "@/components/customer/screen";
import { BookingStatusBadge } from "@/components/booking-status";
import { Badge } from "@/components/ui/badge";
import { usePanels } from "@/components/panels";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { act } from "@/lib/demo/act";
import { awayWhy, checkIn, finishLine, getBooking, getCustomer, getLounge, getService, getStaff, peso, readyToPay, shiftOn, toDeduct, undoCheckIn, undoFinishLine } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { addDays, dateLabel, clock, DAY, fullDate, longDay, shortDay } from "@/lib/demo/time";
import { Client } from "./details";
import { isClinical } from "./shell";

export function DayScreen() {
  const { state: s } = useDemo();
  const { show } = usePanels();
  /** Whose notes and past visits are open. */
  const [client, setClient] = useState("");
  const [day, setDay] = useState(s.day);
  const me = getStaff(s, s.staffId);
  const [view, setView] = useState("Day");
  const assigned = s.bookings.filter((b) => b.status !== "cancelled" && b.lines.some((l) => l.staffId === me.id));
  const rows = assigned
    .filter((b) => b.day === day)
    .flatMap((b) => b.lines.filter((l) => l.staffId === me.id).map((line) => ({ b, line })))
    .sort((x, y) => x.line.start - y.line.start);
  // Finished visits shrink to a line at the end, so whoever is next stays at the top
  const over = ({ b }: (typeof rows)[number]) => ["completed", "no_show"].includes(b.status);
  const past = rows.filter(over);
  // One main button on the page: the client in the chair, or else the next to arrive
  const current = (rows.find(({ b, line }) => b.status === "checked_in" && !line.done) ?? rows.find(({ b }) => b.status === "confirmed"))?.line.id;
  /** When this person's part of a visit starts. */
  const mine = (b: (typeof assigned)[number]) => Math.min(...b.lines.filter((l) => l.staffId === me.id).map((l) => l.start));
  // Weeks run from today, so today comes first and any date, past or future, falls in one of them
  const first = addDays(s.day, Math.floor((Date.parse(day) - Date.parse(s.day)) / DAY / 7) * 7);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(first, i);
    return { date, visits: assigned.filter((b) => b.day === date).sort((a, b) => mine(a) - mine(b)) };
  });
  const off = awayWhy(s, me, day);
  const shift = shiftOn(me, day);
  return (
    <main>
      <h1 className="display px-2 pt-2">{view === "Week" ? `${dateLabel(first)} to ${dateLabel(addDays(first, 6))}` : day === s.day ? "Today" : longDay(day)}</h1>
      {view === "Day" && <p className="px-2 pt-1 text-muted-foreground tabular-nums">{fullDate(day)}, {off === "Closed" ? "lounge closed" : off || !shift ? "day off" : `${clock(shift.starts)} to ${clock(shift.ends)}`}{!off && shift && <span className="block">Break {clock(shift.breakStarts)} to {clock(shift.breakEnds)}</span>}</p>}
      <div className="flex flex-wrap items-center gap-1 pt-5 pb-3">
        <Choices view label="Schedule" value={view} onChange={setView} options={["Day", "Week"].map((value) => ({ value, label: value }))} />
        <div className="ml-auto flex items-center">
        {day !== s.day && <Button variant="ghost" className="h-11 px-3" onClick={() => setDay(s.day)}>Today</Button>}
        <span title="Choose a date" className="relative grid size-11 shrink-0 place-items-center rounded-full outline-offset-2 outline-(--focus-ring,#d42a66) hover:bg-hover has-focus-visible:outline-2">
          <CalendarDays aria-hidden strokeWidth={1.6} className="size-5" />
          <input type="date" aria-label="Choose a date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full" />
        </span>
        <Button variant="ghost" size="icon" aria-label="Previous week" title="Previous week" onClick={() => setDay(addDays(day, -7))}><ChevronLeft /></Button>
        <Button variant="ghost" size="icon" aria-label="Next week" title="Next week" onClick={() => setDay(addDays(day, 7))}><ChevronRight /></Button>
        </div>
      </div>
      {view === "Day" && (
        <ToggleGroup aria-label="Day" spacing={1} value={[day]} onValueChange={(v) => v[0] && setDay(v[0])} className="mb-3 grid w-full grid-cols-7 rounded-none">
          {week.map(({ date, visits }) => (
            <ToggleGroupItem key={date} value={date} aria-label={`${dateLabel(date)}, ${visits.length || "no"} ${visits.length === 1 ? "visit" : "visits"}`} className="relative mx-auto size-12 min-w-0 flex-col gap-0 rounded-full px-0 pb-1.5 text-[11px] leading-tight aria-pressed:text-accent-foreground">
              {shortDay(date)}
              <span className="text-[17px] leading-tight tabular-nums">{Number(date.slice(8))}</span>
              {visits.length > 0 && <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-primary" />}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      {view === "Week" ? (
        <ul className="rounded-3xl bg-card px-5 py-2">
          {week.map(({ date, visits }) => {
            const away = awayWhy(s, me, date);
            return (
              <li key={date} className="row p-0">
                <button type="button" className="flex min-h-14 w-full cursor-pointer gap-4 rounded-xl px-3 py-3.5 text-left hover:bg-muted" onClick={() => { setDay(date); setView("Day"); }}>
                  <span className={cn("w-24 shrink-0", date === s.day && "font-medium text-accent-foreground")}>{date === s.day ? "Today" : dateLabel(date)}</span>
                  <span className="min-w-0 grow">
                    {visits.map((b) => <span key={b.id} className="flex gap-3"><span className="w-18 shrink-0 text-muted-foreground tabular-nums">{clock(mine(b))}</span><span className="truncate">{getCustomer(s, b.customerId).name}</span></span>)}
                    {(away || !visits.length) && <span className="text-muted-foreground">{away === "Day off" ? "Off" : away || "No visits"}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <>
        {!rows.length && !off && <Nothing>No visits</Nothing>}
        <ul className="flex flex-col gap-3">
          {rows.filter((x) => !over(x)).map(({ b, line }) => {
            const c = getCustomer(s, b.customerId);
            const main = line.id === current ? { size: "cta" as const } : { variant: "secondary" as const, className: "h-13 text-base" };
            const others = b.lines.filter((l) => l.staffId !== me.id);
            return (
              <li key={line.id} className="flex flex-col gap-4 rounded-3xl bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><button type="button" aria-label={`${c.name}, notes and past visits`} onClick={() => setClient(c.id)} className="title -mx-2 -my-1.5 flex min-h-11 cursor-pointer items-center gap-1 rounded-xl px-2 text-left wrap-anywhere hover:bg-muted">{c.name}<ChevronRight aria-hidden strokeWidth={1.6} className="size-5 shrink-0 text-muted-foreground" /></button><p className="pt-0.5">{getService(s, line.serviceId).name}</p><p className="text-muted-foreground tabular-nums">{clock(line.start)} to {clock(line.start + line.minutes)}</p></div>
                  <BookingStatusBadge status={b.status} label={b.status !== "checked_in" ? undefined : readyToPay(b) ? "Ready to pay" : line.done ? `Waiting for ${b.lines.filter((l) => !l.done).map((l) => getStaff(s, l.staffId).name.split(" ")[0]).join(" and ")}` : undefined} />
                </div>
                {(c.allergy || toDeduct(s, b) > 0 || b.loungeId !== me.loungeId) && (
                  <div className="flex flex-wrap gap-2">
                    {b.loungeId !== me.loungeId && <Badge variant="warn">At {getLounge(s, b.loungeId).name}</Badge>}
                    {c.allergy && <AllergyBadge allergy={c.allergy} />}
                    {toDeduct(s, b) > 0 && <Badge variant="soft">Fee paid, {peso(toDeduct(s, b))}</Badge>}
                  </div>
                )}
                {others.map((l) => <Line key={l.id} label={getService(s, l.serviceId).name} detail={`With ${getStaff(s, l.staffId).name}`}>{clock(l.start)}</Line>)}
                {c.notes && <p className="text-muted-foreground">{c.notes}</p>}
                {b.status === "confirmed" && b.day === s.day && <Button {...main} onClick={() => act((st, now) => checkIn(st, now, b.id, "staff"), "Checked in", (st, at) => undoCheckIn(st, b.id, at))}>Check in</Button>}
                {b.status === "checked_in" && !line.done && <Button {...main} onClick={() => act((st) => { finishLine(st, b.id, line.id); return readyToPay(getBooking(st, b.id)); }, (ready) => (ready ? "Finished. Reception can take the payment." : "Finished"), (st) => undoFinishLine(st, b.id, line.id))}>Finish</Button>}
                {b.status === "checked_in" && line.done && <Button variant="secondary" className="h-13 text-base" onClick={() => act((st) => undoFinishLine(st, b.id, line.id), "Open again")}><RotateCcw data-icon="inline-start" />Not finished yet</Button>}
                {b.status === "pending_review" && isClinical(me.role) && <Link href="/me/clinical" className={buttonVariants({ size: "cta" })}>Check health answers</Link>}
                {["pending_fee", "pending_review", "confirmed"].includes(b.status) && <Button variant="ghost" className="-my-2 h-11 self-center" onClick={() => show({ kind: "visit", id: b.id, own: true })}>Change visit</Button>}
              </li>
            );
          })}
        </ul>
        {past.length > 0 && (
          <section className="pt-6">
            <h2 className="title px-2 pb-3">Done</h2>
            <ul className="rounded-3xl bg-card px-5 py-2">
              {past.map(({ b, line }) => (
                <li key={line.id} className="row p-0"><button type="button" onClick={() => setClient(b.customerId)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-muted">
                  <span className="min-w-0 grow"><span className="block font-medium">{getCustomer(s, b.customerId).name}</span><span className="block text-sm text-muted-foreground tabular-nums">{clock(line.start)}, {getService(s, line.serviceId).name}</span></span>
                  {b.status === "no_show" && <BookingStatusBadge status={b.status} />}
                  <ChevronRight aria-hidden strokeWidth={1.6} className="size-5 shrink-0 text-muted-foreground" />
                </button></li>
              ))}
            </ul>
          </section>
        )}
      </>}
      <Dialog open={!!client} onOpenChange={(v) => !v && setClient("")}>
        {client && <DialogContent><Client id={client} staffId={me.id} onClose={() => setClient("")} /></DialogContent>}
      </Dialog>
    </main>
  );
}
