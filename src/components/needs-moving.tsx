"use client";

import { ChevronRight } from "lucide-react";
import { usePanels } from "@/components/panels";
import { awayWhy, bookingName, getCustomer, getLounge, getStaff, leftOpen, movedAway, needsMoving, reviewMissed, startOf } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";

/** Booked visits nobody can do any more, because of a closure, new hours, a day off or someone leaving. */
export function NeedsMoving({ loungeId = "" }: { loungeId?: string }) {
  const { state: s, now } = useDemo();
  const visits = [...s.bookings.filter((b) => reviewMissed(b, now)), ...needsMoving(s, now)].filter((b) => !loungeId || b.loungeId === loungeId);
  if (!visits.length) return null;
  return (
    <Notice
      title={visits.length === 1 ? "1 booked visit needs a new time or person" : `${visits.length} booked visits need a new time or person`}
      visits={visits}
      note={(b) => {
        const why = b.lines.flatMap((l) => {
          const x = getStaff(s, l.staffId);
          if (movedAway(s, l)) return [`${x.name} now works at ${getLounge(s, x.loungeId).name}`];
          const away = awayWhy(s, x, b.day);
          return away === "Closed" ? [`${getLounge(s, x.loungeId).name} is closed`] : away === "Day off" ? [`${x.name} is off`] : away ? [`${x.name} won’t be working here`] : [];
        });
        return [...new Set(why)].join(", ") || (reviewMissed(b, now) ? "Its time passed before the health check" : "Outside the new hours");
      }}
    />
  );
}

/** Visits from earlier days still waiting for an ending, so points, fees and no-shows stay right. */
export function LeftOpen() {
  const { state: s } = useDemo();
  const visits = leftOpen(s);
  if (!visits.length) return null;
  return <Notice title={visits.length === 1 ? "1 past visit is still open" : `${visits.length} past visits are still open`} visits={visits} note={(b) => (b.status === "checked_in" ? "Checked in, not completed" : "Did they come?")} />;
}

function Notice({ title, visits, note }: { title: string; visits: Booking[]; note: (b: Booking) => string }) {
  const { state: s } = useDemo();
  const { show } = usePanels();
  return (
    <section aria-label={title} className="mb-3 rounded-3xl bg-warn p-2 text-warn-foreground">
      <h2 className="px-3 pt-2 pb-1 font-medium">{title}</h2>
      <ul className="flex max-h-72 flex-col overflow-y-auto">
        {visits.map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => show({ kind: "visit", id: b.id })} className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left outline-none hover:bg-card/60">
              <span className="min-w-0 grow">
                <span className="block font-medium">{getCustomer(s, b.customerId).name}, {dateLabel(b.day)}, {clock(startOf(b))}</span>
                <span className="block text-sm">{bookingName(s, b)}. {note(b)}{!note(b).endsWith("?") && "."}</span>
              </span>
              <ChevronRight className="size-5 shrink-0" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
