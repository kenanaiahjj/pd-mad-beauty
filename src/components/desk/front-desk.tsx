"use client";

import { useState } from "react";
import { usePanels } from "@/components/panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { bookingName, checkIn, endOf, getCustomer, getStaff, readyToPay, startOf, undoCheckIn } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, minuteOf } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

/** Who reception deals with next: people to check in, and people in the lounge with those ready to pay first. */
export function FrontDesk({ loungeId }: { loungeId: string }) {
  const { state: s, now } = useDemo();
  const { show } = usePanels();
  const minute = minuteOf(now);
  const today = s.bookings.filter((b) => b.day === s.day && (!loungeId || b.loungeId === loungeId));
  const due = today.filter((b) => ["confirmed", "pending_review"].includes(b.status) && startOf(b) <= minute + 60).sort((a, b) => startOf(a) - startOf(b));
  const inside = today.filter((b) => b.status === "checked_in").sort((a, b) => Number(readyToPay(b)) - Number(readyToPay(a)) || endOf(a) - endOf(b));
  if (!due.length && !inside.length) return null;
  const both = due.length > 0 && inside.length > 0;
  const name = (b: Booking) => getCustomer(s, b.customerId).name;
  return (
    <div className="@container mb-3"><div className={cn("grid gap-3", both && "@min-[45rem]:grid-cols-2")}>
      <List title="Arriving" wide={!both} visits={due} row={(b) => {
        const wait = startOf(b) - minute;
        return (
          <Row key={b.id} b={b} name={name(b)} note={`${clock(startOf(b))}, ${bookingName(s, b)}`} badge={b.status === "pending_review" ? "Waiting for the nurse" : wait < 0 ? (wait > -60 ? `${-wait} min late` : "Late") : ""}>
            {b.status === "confirmed" && <Button variant="outline" aria-label={`Check in ${name(b)}`} onClick={() => act((st, at) => checkIn(st, at, b.id), `${name(b)} is checked in`, (st, at) => undoCheckIn(st, b.id, at))}>Check in</Button>}
          </Row>
        );
      }} />
      <List title="In the lounge" wide={!both} visits={inside} row={(b) => {
        const ready = readyToPay(b);
        const staff = [...new Set(b.lines.filter((l) => !l.done).map((l) => getStaff(s, l.staffId).name.split(" ")[0]))].join(" and ");
        return (
          <Row key={b.id} b={b} name={name(b)} note={ready ? bookingName(s, b) : `With ${staff}, until ${clock(endOf(b))}`} badge={ready ? "Ready to pay" : ""}>
            {/* Staff can forget to tap Finish, so it also shows once the time is up */}
            {(ready || endOf(b) <= minute) && <Button variant={ready ? "default" : "outline"} aria-label={`Complete ${name(b)}’s visit`} onClick={() => show({ kind: "points", customerId: b.customerId, bookingId: b.id })}>Complete</Button>}
          </Row>
        );
      }} />
    </div></div>
  );
}

/** Shows a few, so the calendar stays in view. `wide` is when it has the page to itself. */
function List({ title, visits, wide, row }: { title: string; visits: Booking[]; wide: boolean; row: (b: Booking) => React.ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = wide ? 4 : 3;
  if (!visits.length) return null;
  return (
    <section aria-label={title} className="min-w-0 rounded-3xl bg-card px-5 py-3">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="font-heading text-lg leading-snug font-medium">{title} <span className="font-normal text-muted-foreground tabular-nums">{visits.length}</span></h2>
        {visits.length > shown && <Button variant="ghost" className="-mr-4" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : "Show all"}</Button>}
      </div>
      <ul className={cn(wide && "@min-[45rem]:grid @min-[45rem]:grid-cols-2 @min-[45rem]:gap-x-10")}>{(all ? visits : visits.slice(0, shown)).map(row)}</ul>
    </section>
  );
}

function Row({ b, name, note, badge, children }: { b: Booking; name: string; note: string; badge: string; children: React.ReactNode }) {
  const { show } = usePanels();
  return (
    <li className="flex min-h-14 items-center gap-4 py-1.5">
      <button type="button" onClick={() => show({ kind: "visit", id: b.id })} className="min-h-11 min-w-0 grow cursor-pointer rounded-lg text-left">
        <span className="flex items-center gap-2"><span className="truncate font-medium">{name}</span>{badge && <Badge variant={badge === "Ready to pay" ? "ok" : "warn"} className="shrink-0">{badge}</Badge>}</span>
        <span className="block truncate text-sm text-muted-foreground">{note}</span>
      </button>
      {children}
    </li>
  );
}
