"use client";

import { useState } from "react";
import { Choices } from "@/components/fluid/choices";
import { Nothing } from "@/components/app-shell";
import { BookingStatusBadge } from "@/components/booking-status";
import { TimePickerDays } from "@/components/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { awayWhy, checkIn, finishLine, getCustomer, getService, getStaff, peso, shiftOn, toDeduct, undoCheckIn } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { addDays, dateLabel, clock, fullDate, longDay } from "@/lib/demo/time";

export function DayScreen() {
  const { state: s } = useDemo();
  const [day, setDay] = useState(s.day);
  const me = getStaff(s, s.staffId);
  const [view, setView] = useState("Day");
  const assigned = s.bookings.filter((b) => b.status !== "cancelled" && b.lines.some((l) => l.staffId === me.id));
  const rows = assigned
    .filter((b) => b.day === day)
    .flatMap((b) => b.lines.filter((l) => l.staffId === me.id).map((line) => ({ b, line })))
    .sort((x, y) => x.line.start - y.line.start);
  const off = awayWhy(s, me, day);
  const shift = shiftOn(me, day);
  return (
    <main>
      <h1 className="display px-2 pt-2 pb-5">{longDay(day)}, {fullDate(day)}</h1>
      <Choices label="Schedule" value={view} onChange={setView} options={["Day", "Week"].map((value) => ({ value, label: value }))} />
      <TimePickerDays from={s.day} day={day} onDay={setDay} />
      {view === "Week" ? (
        <ul className="divide-y rounded-3xl bg-card px-5">
          {Array.from({ length: 7 }, (_, i) => {
            const date = addDays(day, i);
            const visits = assigned.filter((b) => b.day === date);
            const away = awayWhy(s, me, date);
            return (
              <li key={date}>
                <button type="button" className="flex w-full cursor-pointer justify-between gap-3 py-4" onClick={() => { setDay(date); setView("Day"); }}>
                  <span>{dateLabel(date)}</span>
                  <span>{away && `${away === "Day off" ? "Off" : away} · `}{visits.length} {visits.length === 1 ? "visit" : "visits"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <>
        <p className="px-2 py-4 text-muted-foreground">{off === "Closed" ? "The lounge is closed." : off || !shift ? "You’re off." : `${clock(shift.starts)} to ${clock(shift.ends)}, break at ${clock(shift.breakStarts)}.`}</p>
        {!rows.length && !off && <Nothing>No customers booked with you on this day.</Nothing>}
        <ul className="flex flex-col gap-3">
          {rows.map(({ b, line }) => {
            const c = getCustomer(s, b.customerId);
            const others = b.lines.filter((l) => l.staffId !== me.id);
            return (
              <li key={line.id} className="flex flex-col gap-3 rounded-[28px] bg-card p-5 shadow-(--shadow-card)">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-sm text-muted-foreground tabular-nums">{clock(line.start)} to {clock(line.start + line.minutes)}</p><p className="text-lg font-medium">{c.name}</p><p>{getService(s, line.serviceId).name}</p></div>
                  <BookingStatusBadge status={b.status} label={line.done && b.status === "checked_in" ? "Your part is done" : undefined} />
                </div>
                {(c.allergy || b.feeStatus === "due" || toDeduct(s, b) > 0) && (
                  <div className="flex flex-wrap gap-2">
                    {c.allergy && <Badge variant="bad">Allergy: {c.allergy}</Badge>}
                    {b.feeStatus === "due" && b.status === "pending_fee" && <Badge variant="warn">{peso(b.fee)} fee not paid yet</Badge>}
                    {toDeduct(s, b) > 0 && <Badge variant="soft">Fee paid, {peso(toDeduct(s, b))}</Badge>}
                  </div>
                )}
                {others.map((l) => <p key={l.id} className="text-muted-foreground">Linked visit: {getService(s, l.serviceId).name} with {getStaff(s, l.staffId).name}, {clock(l.start)}</p>)}
                {c.notes && <p className="text-muted-foreground">{c.notes}</p>}
                {b.status === "confirmed" && b.day === s.day && <Button size="cta" onClick={() => act((st, now) => checkIn(st, now, b.id, "staff"), "Checked in", (st, at) => undoCheckIn(st, b.id, at))}>Check in</Button>}
                {b.status === "checked_in" && !line.done && <Button size="cta" onClick={() => act((st) => finishLine(st, b.id, line.id), "Marked as done")}>Mark my service done</Button>}
              </li>
            );
          })}
        </ul>
      </>}
    </main>
  );
}
