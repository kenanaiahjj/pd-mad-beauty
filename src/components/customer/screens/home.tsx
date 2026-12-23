"use client";

import { Bell, ChevronRight, CircleUserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LoungeMark } from "@/components/lounge-mark";
import { ProductImage } from "@/components/product-image";
import { BookingStatusBadge } from "@/components/booking-status";
import { bookingImage, bookingName, getLounge, isUpcoming, startOf } from "@/lib/demo/rules";
import { clock, dateLabel, minuteOf } from "@/lib/demo/time";
import { getKind, isOffered } from "@/lib/demo/catalog";
import { BookAgain } from "../book-again";
import { MemberCard } from "../member-card";
import { TabBar } from "../tab-bar";
import { useMe } from "../use-me";

const step = (i: number) => ({ "--i": i }) as React.CSSProperties;
const round = "relative grid size-11 shrink-0 place-items-center rounded-full bg-card transition-[scale] duration-150 outline-none active:scale-[0.97] [&_svg]:size-5.5";

/** Home is opened many times a day, so it only makes an entrance the first time. The class has to go afterwards: Next.js hides visited pages, and showing one again would replay it. */
let greeted = false;

export function HomeScreen() {
  const [rise, setRise] = useState(greeted ? "" : "rise");
  function settled() {
    greeted = true;
    setRise("");
  }
  const { s, now, me, lang, t } = useMe();
  const hour = Math.floor(minuteOf(now) / 60);
  const next = s.bookings.filter((b) => b.customerId === me.id && isUpcoming(b) && b.day >= s.day).sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b))[0];
  // A new lounge appears once there is something to book
  const lounges = s.lounges.filter((l) => s.services.some((x) => x.loungeId === l.id && isOffered(s, x)));
  const unread = s.messages.filter((m) => m.customerId === me.id && !m.read).length;
  return (
    <main className="dawn min-h-dvh pb-32">
      <section className="px-4 pt-[max(calc(env(safe-area-inset-top)+20px),52px)] pb-1">
        <div className="flex items-start gap-2 pb-5 pl-1">
          <h1 className="display min-w-0 grow pt-1 break-words">
            {hour < 12 ? t("Morning,", "Magandang umaga,") : hour < 18 ? t("Afternoon,", "Magandang hapon,") : t("Evening,", "Magandang gabi,")}{" "}
            {me.name.split(" ")[0]}
          </h1>
          <Link href="/inbox" aria-label={unread ? t(`Inbox, ${unread} new`, `Inbox, ${unread} bago`) : "Inbox"} className={round}>
            <Bell strokeWidth={1.6} />
            {unread > 0 && <span className="absolute top-0 right-0 size-3 rounded-full border-2 border-card bg-primary" />}
          </Link>
          <Link href="/profile" aria-label={t("Profile", "Profile")} className={round}><CircleUserRound strokeWidth={1.6} /></Link>
        </div>
        <div className={rise}><MemberCard home /></div>
        {next && (
          <div className={`${rise} pt-6`} style={step(1)}>
            <h2 className="title px-1 pb-3">{t("Next visit", "Susunod na visit")}</h2>
            <Link href={`/visit?id=${next.id}`} className="flex items-center gap-3.5 rounded-3xl bg-card p-3 pr-3.5 transition-[scale] duration-150 active:scale-[0.97]">
              <ProductImage name={bookingImage(s, next)} sizes="64px" className="size-16 shrink-0 rounded-lg" />
              <span className="min-w-0 grow">
                <span className="block font-medium">{bookingName(s, next)}</span>
                <span className="block text-sm text-muted-foreground">{dateLabel(next.day, lang)}, {clock(startOf(next))}<span className="block">{getLounge(s, next.loungeId).name}</span></span>
                {next.status !== "confirmed" && <span className="mt-1.5 block"><BookingStatusBadge lang={lang} status={next.status} /></span>}
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
            </Link>
          </div>
        )}
      </section>
      <nav aria-labelledby="lounges" className={`${rise} grid gap-2 px-4 pt-6 ${lounges.length === 4 ? "grid-cols-2" : "grid-cols-3"}`} style={step(2)}>
        <h2 id="lounges" className="title col-span-full px-1 pb-1">{t("Our lounges", "Mga lounge namin")}</h2>
        {lounges.map((l) => (
          <Link key={l.id} href={`/book?lounge=${l.id}`} className="relative isolate flex min-h-54 flex-col overflow-hidden rounded-2xl bg-card p-3.5 text-[15px] leading-tight tracking-[-0.02em] font-medium transition-[scale] duration-150 active:scale-[0.97]">
            {(l.logo || l.mark) && <span className="mb-2 flex h-10 items-center text-(--wine)"><LoungeMark lounge={l} /></span>}
            <span className="line-clamp-2">{l.name}</span>
            <span className="sr-only">{[...new Set(s.services.filter((x) => x.loungeId === l.id && isOffered(s, x)).map((x) => x.kind))].map((k) => t(getKind(s, k).name, getKind(s, k).fil)).join(", ")}</span>
            <ProductImage name={l.image} sizes="130px" className="absolute inset-x-2 bottom-2 -z-10 aspect-square h-auto w-[calc(100%-1rem)] rounded-lg" />
          </Link>
        ))}
      </nav>
      <div className={rise} style={step(3)} onAnimationEnd={(e) => e.target === e.currentTarget && settled()}><BookAgain /></div>
      <TabBar />
    </main>
  );
}
