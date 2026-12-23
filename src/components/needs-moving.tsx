"use client";

import { ChevronRight } from "lucide-react";
import { usePanels } from "@/components/panels";
import { awayWhy, bookingName, getCustomer, getLounge, getStaff, needsMoving, reviewMissed, startOf } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel } from "@/lib/demo/time";

/** Booked visits nobody can do any more, because of a closure, new hours, a day off or someone leaving. */
export function NeedsMoving({ loungeId = "" }: { loungeId?: string }) {
  const { state: s, now } = useDemo();
  const { show } = usePanels();
  const visits = [...s.bookings.filter((b) => reviewMissed(b, now)), ...needsMoving(s, now)].filter((b) => !loungeId || b.loungeId === loungeId);
  if (!visits.length) return null;
  return (
    <section aria-label="Visits that need moving" className="mb-3 rounded-[28px] bg-warn p-2 text-warn-foreground">
      <h2 className="px-3 pt-2 pb-1 font-medium">{visits.length === 1 ? "1 booked visit needs" : `${visits.length} booked visits need`} a new time or person</h2>
      <ul className="flex max-h-72 flex-col overflow-y-auto">
        {visits.map((b) => {
          const why = b.lines.flatMap((l) => {
            const x = getStaff(s, l.staffId);
            const away = awayWhy(s, x, b.day);
            return away === "Closed" ? [`${getLounge(s, x.loungeId).name} is closed`] : away === "Day off" ? [`${x.name} is off`] : away ? [`${x.name} won’t be working here`] : [];
          });
          return (
            <li key={b.id}>
              <button type="button" onClick={() => show({ kind: "visit", id: b.id })} className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[20px] px-3 py-2 text-left outline-none hover:bg-card/60 focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="min-w-0 grow">
                  <span className="block font-medium">{getCustomer(s, b.customerId).name}, {dateLabel(b.day)}, {clock(startOf(b))}</span>
                  <span className="block text-sm">{bookingName(s, b)}. {[...new Set(why)].join(", ") || (reviewMissed(b, now) ? "Its time passed before the clinical review" : "Outside the new hours")}.</span>
                </span>
                <ChevronRight className="size-5 shrink-0" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
