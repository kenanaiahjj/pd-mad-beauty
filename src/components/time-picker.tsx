"use client";

import { useEffect, useRef, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { addDays, clock, dateLabel, shortDay } from "@/lib/demo/time";
import { cn } from "@/lib/utils";

type DaysProps = { from: string; day: string; onDay: (day: string) => void; lang?: "en" | "fil"; className?: string };

export function TimePickerDays({ from, day, onDay, lang = "en", className }: DaysProps) {
  // Two weeks, or further when it opens on a visit beyond that
  const [last] = useState(() => (day > addDays(from, 13) ? addDays(day, 7) : addDays(from, 13)));
  const days: string[] = [];
  for (let d = from; d <= last; d = addDays(d, 1)) days.push(d);
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chosen = row.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (chosen && row.current) row.current.scrollLeft = chosen.offsetLeft - row.current.offsetLeft - row.current.clientWidth / 2 + chosen.offsetWidth / 2;
  }, []);
  return (
    <ToggleGroup
      ref={row}
      aria-label={lang === "fil" ? "Araw" : "Day"}
      spacing={1}
      value={[day]}
      onValueChange={(v) => v[0] && onDay(v[0])}
      className={cn("w-full overflow-x-auto rounded-none px-1 py-2 [scrollbar-width:none]", className)}
    >
      {days.map((d) => (
        <ToggleGroupItem key={d} value={d} aria-label={dateLabel(d, lang)} className="size-13 min-w-13 flex-col gap-0 rounded-full px-0 text-[11px] leading-tight aria-pressed:text-accent-foreground">
          {shortDay(d, lang)}
          <span className="text-[17px] leading-tight tabular-nums">{Number(d.slice(8))}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Fourteen days in a row, then the open times on the chosen one. */
export function TimePicker({
  from,
  day,
  onDay,
  slots,
  start,
  onStart,
  lang = "en",
  empty = "No open times on this day. Try another.",
  daysClassName,
}: {
  from: string;
  day: string;
  onDay: (day: string) => void;
  slots: number[];
  start: number | null;
  onStart: (start: number) => void;
  lang?: "en" | "fil";
  empty?: string;
  daysClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <TimePickerDays from={from} day={day} onDay={onDay} lang={lang} className={daysClassName} />
      {slots.length ? (
        [
          { label: lang === "fil" ? "Umaga" : "Morning", from: 0, to: 12 },
          { label: lang === "fil" ? "Hapon" : "Afternoon", from: 12, to: 18 },
          { label: lang === "fil" ? "Gabi" : "Evening", from: 18, to: 24 },
        ].map(({ label, from, to }) => {
          const times = slots.filter((time) => time >= from * 60 && time < to * 60);
          return times.length > 0 && (
            <div key={label}>
              <h3 className="mb-3 px-1 text-[15px] font-medium">{label}</h3>
              <ToggleGroup
                aria-label={label}
                variant="slot"
                value={start !== null && times.includes(start) ? [String(start)] : []}
                onValueChange={(v) => v[0] && onStart(Number(v[0]))}
                className="grid w-full grid-cols-3 rounded-none"
              >
                {times.map((time) => (
                  <ToggleGroupItem key={time} value={String(time)} className="h-13 tabular-nums">
                    {clock(time)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          );
        })
      ) : (
        <p className="rounded-3xl bg-card px-5 py-6 text-center text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}
