"use client";

import { usePanels } from "@/components/panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { bookingName, checkIn, getCustomer, startOf, undoCheckIn } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, minuteOf } from "@/lib/demo/time";

const SHOWN = 4;

/** Confirmed visits that are late or start within the hour, with one tap to check in. */
export function Arriving() {
  const { state: s, now } = useDemo();
  const { show } = usePanels();
  const minute = minuteOf(now);
  const due = s.bookings.filter((b) => b.day === s.day && b.status === "confirmed" && startOf(b) <= minute + 60).sort((a, b) => startOf(a) - startOf(b));
  return (
    <>
      {due.length > 0 && (
        <div className="@container"><section aria-label="Arriving" className="mb-3 rounded-3xl bg-card px-5 py-3 @min-[45rem]:flex @min-[45rem]:items-start @min-[45rem]:gap-x-8 @min-[45rem]:py-1.5">
          <div className="flex items-baseline gap-x-2 @min-[45rem]:min-h-14 @min-[45rem]:flex-col @min-[45rem]:justify-center">
            <h2 className="font-heading text-lg leading-snug font-medium">Arriving</h2>
            {due.length > SHOWN && <p className="text-sm whitespace-nowrap text-muted-foreground">{due.length - SHOWN} more below</p>}
          </div>
          <ul className="min-w-0 grow @min-[45rem]:grid @min-[45rem]:grid-cols-[repeat(auto-fill,minmax(270px,1fr))] @min-[45rem]:gap-x-8">
            {due.slice(0, SHOWN).map((b) => {
              const name = getCustomer(s, b.customerId).name;
              const wait = startOf(b) - minute;
              return (
                <li key={b.id} className="flex items-center gap-4 py-1.5">
                  <button type="button" onClick={() => show({ kind: "visit", id: b.id })} className="min-h-11 min-w-0 grow cursor-pointer text-left">
                    <span className="flex items-center gap-2"><span className="truncate font-medium">{name}</span>{wait < 0 && <Badge variant="warn">{wait > -60 ? `${-wait} min late` : "Late"}</Badge>}</span>
                    <span className="block truncate text-sm text-muted-foreground">{clock(startOf(b))}, {bookingName(s, b)}</span>
                  </button>
                  <Button variant="outline" aria-label={`Check in ${name}`} onClick={() => act((st, at) => checkIn(st, at, b.id), `${name} is checked in`, (st, at) => undoCheckIn(st, b.id, at))}>Check in</Button>
                </li>
              );
            })}
          </ul>
        </section></div>
      )}
    </>
  );
}
