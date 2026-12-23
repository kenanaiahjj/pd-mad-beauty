"use client";

import Link from "next/link";
import { useState } from "react";
import { BookingStatusBadge } from "@/components/booking-status";
import { ProductImage } from "@/components/product-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { bookingImage, bookingName, getLounge, isUpcoming, startOf } from "@/lib/demo/rules";
import { clock, dateLabel } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";
import { canRebook, rebookHref } from "../book-again";
import { Milestones } from "../milestones";
import { Panel, SectionTitle } from "../screen";
import { TabBar } from "../tab-bar";
import { useMe } from "../use-me";

/** How many past visits show at first. */
const RECENT = 5;

export function VisitsScreen() {
  const { s, me, lang, t } = useMe();
  const [all, setAll] = useState(false);
  const mine = s.bookings.filter((b) => b.customerId === me.id);
  // A visit nobody closed off is over once its day is
  const coming = (b: Booking) => isUpcoming(b) && b.day >= s.day;
  const next = mine.filter(coming).sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b));
  const past = mine.filter((b) => !coming(b)).sort((a, b) => b.day.localeCompare(a.day));

  const row = (b: Booking) => (
    <Link href={`/visit?id=${b.id}`} className="flex min-w-0 grow items-center gap-3 rounded-2xl transition-[scale] duration-150 active:scale-[0.97]">
      <ProductImage name={bookingImage(s, b)} sizes="64px" className="size-16 shrink-0 rounded-lg" />
      <span className="min-w-0 grow">
        <span className="block font-medium">{bookingName(s, b)}</span>
        <span className="block text-sm text-muted-foreground">{dateLabel(b.day, lang)}, {clock(startOf(b))}<span className="block">{getLounge(s, b.loungeId).name}</span></span>
        {!["completed", "confirmed"].includes(b.status) && <span className="mt-1.5 block"><BookingStatusBadge lang={lang} status={b.status} /></span>}
      </span>
    </Link>
  );

  return (
    <main className="min-h-dvh pt-[max(env(safe-area-inset-top),44px)] pb-32">
      <h1 className="display px-5 pb-5">{t("Your", "Mga")} {t("visits", "visit mo")}</h1>
      {next.length ? (
        <Panel><ul className="flex flex-col gap-5">{next.map((b) => <li key={b.id} className="flex">{row(b)}</li>)}</ul></Panel>
      ) : (
        <Panel className="flex flex-col items-center gap-5 py-10 text-center">
          <p>{t("Nothing booked yet.", "Wala ka pang booking.")}</p>
          <Link href="/book" className={buttonVariants()}>{t("Book", "Mag-book")}</Link>
        </Panel>
      )}
      <Milestones />
      {past.length > 0 && (
        <>
          <Panel className="mt-2">
          <SectionTitle>{t("Past visits", "Mga nakaraang visit")}</SectionTitle>
          <ul className="flex flex-col gap-5">
            {(all ? past : past.slice(0, RECENT)).map((b) => (
              <li key={b.id} className="flex items-center gap-2 max-[359px]:flex-col max-[359px]:items-stretch">
                {row(b)}
                {canRebook(s, b) && <Link href={rebookHref(b)} className={buttonVariants({ variant: "secondary", className: "h-11 px-3.5 max-[359px]:ml-19 max-[359px]:self-start" })}>{t("Rebook", "Ulitin")}</Link>}
              </li>
            ))}
          </ul>
          {!all && past.length > RECENT && <Button variant="ghost" className="mt-3 -ml-4 h-11" onClick={() => setAll(true)}>{t("Show all", "Ipakita lahat")}</Button>}
          </Panel>
        </>
      )}
      <TabBar />
    </main>
  );
}
