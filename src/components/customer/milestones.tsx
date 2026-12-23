"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { milestones } from "@/lib/demo/rules";
import { dateLabel, dateWithYear } from "@/lib/demo/time";
import { Gem } from "./gem";
import { Panel, SectionTitle } from "./screen";
import { useMe } from "./use-me";

/** Milestones whose entrance already played. Next.js runs effects again when a kept page comes back. */
const seen = new Set<string>();

/** On the finished visit that reached a milestone: its tile, large, with the visit it marks. */
export function MilestoneReached({ id, visits, earned }: { /** The booking. */ id: string; visits: number; earned: number }) {
  const { t } = useMe();
  const tile = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (seen.has(id)) return;
    const less = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const a = tile.current!.animate(
      less
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ opacity: 0, transform: "translateY(28px) rotate(-22deg) scale(0.8)" }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: "none" }],
      { duration: less ? 200 : 900, delay: less ? 0 : 150, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)", fill: "backwards" },
    );
    a.onfinish = () => seen.add(id);
    return () => a.cancel();
  }, [id]);
  return (
    <Panel className="flex flex-col items-center gap-5 pt-8 pb-7 text-center">
      <span ref={tile}><Gem sparks={visits} className="size-28">{String(visits)}</Gem></span>
      <div>
        <h2 className="title">{visits === 1 ? t("Your first visit", "Unang visit mo") : t(`Your ${visits}th visit`, `Ika-${visits} visit mo`)}</h2>
        {earned > 0 && <p className="pt-1 text-muted-foreground">{t(`You earned ${earned.toLocaleString("en-PH")} points`, `Nakakuha ka ng ${earned.toLocaleString("en-PH")} points`)}</p>}
      </div>
    </Panel>
  );
}

/** Every milestone reached so far, then the next one in grey. Shows nothing before the first finished visit. */
export function Milestones() {
  const { s, me, lang, t } = useMe();
  const { count, reached, next } = milestones(s, me.id);
  if (!reached.length) return null;
  const name = (n: number) => (n === 1 ? t("First visit", "Unang visit") : t(`${n} visits`, `${n} visit`));
  const text = (title: string, detail: string) => (
    <span className="block pt-2.5 text-[13px] leading-snug">
      <span className="block font-medium">{title}</span>
      <span className="block text-muted-foreground tabular-nums">{detail}</span>
    </span>
  );
  return (
    <Panel className="mt-2">
      <SectionTitle>{t("Milestones", "Mga milestone")}</SectionTitle>
      <ul className="-mx-2 grid grid-cols-4 gap-x-1 gap-y-5 text-center">
        {reached.map(({ visits, booking }) => (
          <li key={visits}>
            <Link href={`/visit?id=${booking.id}`} className="block rounded-2xl transition-[scale] duration-150 active:scale-[0.97]">
              <Gem still sparks={visits} className="mx-auto size-14">{String(visits)}</Gem>
              {text(name(visits), booking.day.slice(0, 4) === s.day.slice(0, 4) ? dateLabel(booking.day, lang).replace(/^\S+\s/, "") : dateWithYear(booking.day, lang))}
            </Link>
          </li>
        ))}
        {next && (
          <li>
            <Gem still locked sparks={next} className="mx-auto size-14">{String(next)}</Gem>
            {text(name(next), t(`${next - count} to go`, `${next - count} pa`))}
          </li>
        )}
      </ul>
    </Panel>
  );
}
