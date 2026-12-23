"use client";

import { Bell, ChevronRight, CircleUserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductImage } from "@/components/product-image";
import { BookingStatusBadge } from "@/components/booking-status";
import { balance, peso, bookingImage, bookingName, getLounge, isUpcoming, startOf } from "@/lib/demo/rules";
import { clock, dateLabel, minuteOf } from "@/lib/demo/time";
import type { Kind } from "@/lib/demo/types";
import { BookAgain } from "../book-again";
import { MemberCard } from "../member-card";
import { TabBar } from "../tab-bar";
import { useMe } from "../use-me";

const KIND: Record<Kind, [string, string]> = { lashes: ["lashes", "pilikmata"], nails: ["nails", "kuko"], brows: ["brows", "kilay"], drip: ["drips", "drip"] };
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
  const short = Math.ceil(s.settings.voucherStep / s.settings.pointValue) - balance(s, me.id);
  const unread = s.messages.filter((m) => m.customerId === me.id && !m.read).length;
  return (
    <main className="dawn min-h-dvh pb-32">
      <section className="px-4 pt-[max(calc(env(safe-area-inset-top)+20px),52px)] pb-1">
        <div className="flex items-start gap-2 pb-6 pl-1">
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
        <Link href={me.verified && short <= 0 ? "/voucher" : "/wallet"} className="mt-2 flex items-center gap-3 rounded-3xl bg-card py-4 pr-3.5 pl-5 transition-[scale] duration-150 active:scale-[0.97]">
          <span className="min-w-0 grow">
            {!me.verified ? (
              <>
                <span className="block font-medium">{t("Verify your email", "I-verify ang email")}</span>
                <span className="block text-sm text-muted-foreground">{t("To use your points", "Para magamit ang points mo")}</span>
              </>
            ) : short > 0 ? (
              <span className="block font-medium">{t(`${short.toLocaleString("en-PH")} points to a ${peso(s.settings.voucherStep)} voucher`, `${short.toLocaleString("en-PH")} points na lang, may ${peso(s.settings.voucherStep)} voucher ka na`)}</span>
            ) : (
              <>
                <span className="block font-medium">{t("Use your points", "Gamitin ang points mo")}</span>
                <span className="block text-sm text-muted-foreground">{t("Turn them into a voucher", "Gawing voucher")}</span>
              </>
            )}
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
        </Link>
        {next && (
          <div className={`${rise} pt-8`} style={step(1)}>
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
      <nav aria-labelledby="lounges" className={`${rise} grid gap-2 px-4 pt-8 ${s.lounges.length === 4 ? "grid-cols-2" : "grid-cols-3"}`} style={step(2)}>
        <h2 id="lounges" className="title col-span-full px-1 pb-1">{t("Our lounges", "Mga lounge namin")}</h2>
        {s.lounges.map((l) => (
          <Link key={l.id} href={`/book?lounge=${l.id}`} className="relative isolate flex min-h-48 flex-col overflow-hidden rounded-2xl bg-card p-3.5 text-[15px] leading-tight tracking-[-0.02em] font-medium transition-[scale] duration-150 active:scale-[0.97]">
            {/* eslint-disable-next-line @next/next/no-img-element -- lounge logos are uploaded by the manager */}
            {l.logo ? <img src={l.logo} alt={l.name} className="h-6 max-w-full object-contain object-left" /> : <span className="line-clamp-2">{l.name}</span>}
            <span className="block pt-1 text-xs font-normal text-muted-foreground first-letter:uppercase">{[...new Set(s.services.filter((x) => x.active && x.loungeId === l.id).map((x) => x.kind))].map((k) => t(...KIND[k])).join(", ")}</span>
            <ProductImage name={l.image} sizes="130px" className="absolute inset-x-2 bottom-2 -z-10 aspect-square h-auto w-[calc(100%-1rem)] rounded-lg" />
          </Link>
        ))}
      </nav>
      <div className={rise} style={step(3)} onAnimationEnd={(e) => e.target === e.currentTarget && settled()}><BookAgain /></div>
      <TabBar />
    </main>
  );
}
