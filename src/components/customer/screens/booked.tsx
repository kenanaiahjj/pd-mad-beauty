"use client";

import { Bell, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookingStatusBadge } from "@/components/booking-status";
import { buttonVariants } from "@/components/ui/button";
import { bookingName, endOf, getLounge, getService, getStaff, isFreeToChange, paidLeft, peso, startOf } from "@/lib/demo/rules";
import { clock, DAY, longDay, HOUR, stamp, toMs } from "@/lib/demo/time";
import { AppointmentCard } from "../appointment-card";
import { BookedMoment, useMoment } from "../booked-moment";
import { Dock } from "../dock";
import { LoungeContact } from "../lounge-contact";
import { InstallPrompt } from "../install-prompt";
import { Panel, Screen } from "../screen";
import { useMe } from "../use-me";
import { NotFound } from "./not-found";

const step = (i: number) => ({ "--i": i }) as React.CSSProperties;

function calendarFile(id: string, title: string, place: string, from: number, to: number) {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");
  const safe = (text: string) => text.replace(/[\\;,]/g, "\\$&");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MAD Beauty//EN", "BEGIN:VEVENT", `UID:${id}@madbeauty`, `DTSTAMP:${stamp(from)}`, `DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`, `SUMMARY:${safe(title)}`, `LOCATION:${safe(place)}`, "END:VEVENT", "END:VCALENDAR"];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}

export function BookedScreen() {
  const id = useSearchParams().get("id") ?? "";
  return <Booked key={id} id={id} />;
}

function Booked({ id }: { id: string }) {
  const { s, now, me, lang, t } = useMe();
  const b = s.bookings.find((x) => x.id === id && x.customerId === me.id);
  const { play, playing, finish } = useMoment(id, b?.status === "confirmed");
  if (!b) return <NotFound />;
  const paid = ["paid", "partly_refunded"].includes(b.feeStatus) ? paidLeft(s, b.id) : 0;
  const lounge = getLounge(s, b.loungeId);
  const waiting = b.status === "pending_review";
  if ((!waiting && b.status !== "confirmed") || toMs(b.day, startOf(b)) <= now) {
    const due = b.status === "pending_fee";
    return (
      <Screen back="/visits" backLabel={t("Visits", "Mga visit")} title={bookingName(s, b)}>
        <Panel>
          <BookingStatusBadge lang={lang} status={b.status} />
          <p className="mt-2">{t("Reference", "Sanggunian")} · {b.id}</p>
        </Panel>
        <Dock>
          <Link className={buttonVariants({ size: "cta" })} href={due ? `/pay?id=${b.id}` : `/visit?id=${b.id}`}>
            {due ? t("Pay the fee", "Bayaran ang fee") : t("See this visit", "Tingnan ang visit")}
          </Link>
        </Dock>
      </Screen>
    );
  }
  const reminders = [24, 2].filter((hours) => toMs(b.day, startOf(b)) - hours * HOUR > now);
  const messenger = me.messengerPages ? !!me.messengerPages[b.loungeId] : me.messenger;
  const channels = (hours: number) => [me.push ? "Push" : "Inbox", hours === 24 && "email", !me.push && messenger && "Messenger", !me.push && !messenger && me.mobile && "SMS"].filter(Boolean).join(", ");
  const days = Math.round((toMs(b.day, 0) - toMs(s.day, 0)) / DAY);
  const when = days === 0 ? t("today", "ngayon") : days === 1 ? t("tomorrow", "bukas") : t(longDay(b.day, lang), `sa ${longDay(b.day, lang)}`);
  const sleeps = days === 1 ? t("One more sleep", "Isang tulog na lang") : t(`${days} sleeps to go`, `${days} tulog na lang`);
  const kinds = b.lines.map((l) => getService(s, l.serviceId).kind);
  const tips = [
    kinds.includes("lashes") && t("Come with clean lashes and no mascara.", "Dumating nang malinis ang pilikmata at walang mascara."),
    kinds.includes("brows") && t("Skip brow makeup that day.", "Huwag munang maglagay ng makeup sa kilay."),
    kinds.includes("nails") && t("Bring a photo of a nail design you love.", "Magdala ng larawan ng nail design na gusto mo."),
  ].filter(Boolean);
  return (
    <main style={playing ? ({ "--wait": "0.9s" } as React.CSSProperties) : undefined} className="min-h-dvh overflow-x-clip pt-[max(env(safe-area-inset-top),16px)] pb-40">
      <div className="flex px-4">
        <Link href="/" aria-label={t("Close", "Isara")} className={buttonVariants({ variant: "outline", size: "icon" })}><X strokeWidth={1.6} /></Link>
      </div>
      <AppointmentCard b={b} moment={play} playing={playing} />
      {playing && <BookedMoment words={t(`You’re booked, ${me.name.split(" ")[0]}`, `Booked ka na, ${me.name.split(" ")[0]}`)} onDone={finish} />}
      <div className="px-5 pt-8 pb-7 text-center">
        <h1 style={step(12)} className="display rise">{waiting ? t("Saved for", days < 2 ? "Naka-save para" : "Naka-save") : t("See you", "Kita tayo")} {when}</h1>
        {(waiting || days > 0) && <p style={step(13)} className="rise pt-1.5 text-muted-foreground">
          {waiting ? t("We’ll confirm after a nurse or doctor checks your answers.", "Iko-confirm namin pagkatapos tingnan ng nurse o doktor ang mga sagot mo.") : sleeps}
        </p>}
      </div>
      <div className="flex flex-col gap-2">
        <Panel className="rise" style={step(14)}>
          <div className="flex items-center justify-between gap-3 pb-3">
            <h2 className="title">{t("Your visit", "Ang visit mo")}</h2>
            <span className="text-sm text-muted-foreground tabular-nums">{b.id}</span>
          </div>
          {b.lines.map((l) => (
            <p key={l.id} className="flex justify-between gap-3 py-1.5">
              <span className="font-medium">{getService(s, l.serviceId).name}<span className="block text-[15px] font-normal text-muted-foreground tabular-nums">{clock(l.start)}, {l.minutes} min</span></span>
              <span className="shrink-0 text-muted-foreground">{getStaff(s, l.staffId).name}</span>
            </p>
          ))}
          {paid > 0 && (
            <div className="mt-4 border-t pt-4">
              <p className="flex justify-between font-medium"><span>{t("Fee paid", "Bayad na fee")}</span><span className="tabular-nums">{peso(paid)}</span></p>
              <p className="text-[15px] text-muted-foreground">{t("Comes off your bill", "Ibabawas sa bill mo")}</p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/visit?id=${b.id}`} className={buttonVariants({ variant: "secondary", className: "h-11" })}>{paid > 0 ? t("Receipt", "Resibo") : t("Details", "Mga detalye")}</Link>
            {isFreeToChange(s, now, b) && <Link href={`/visit?id=${b.id}&move=1`} className={buttonVariants({ variant: "secondary", className: "h-11" })}>{t("Move", "Ilipat")}</Link>}
          </div>
        </Panel>
        {!waiting && (tips.length > 0 || reminders.length > 0) && (
          <Panel className="rise" style={step(15)}>
            <h2 className="title pb-3">{t("Before you come", "Bago ka pumunta")}</h2>
            {tips.map((tip) => <p key={String(tip)} className="py-1.5">{tip}</p>)}
            {reminders.map((hours) => (
              <p key={hours} className="flex items-start gap-3 py-1.5">
                <Bell strokeWidth={1.6} aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <span><span className="sr-only">{t("Reminder", "Paalala")} </span>{stamp(toMs(b.day, startOf(b)) - hours * HOUR, lang)}<span className="block text-sm text-muted-foreground">{channels(hours)}</span></span>
              </p>
            ))}
          </Panel>
        )}
        <LoungeContact lounge={lounge} className="rise" style={step(15)} />
      </div>
      <div className="rise" style={step(16)}><InstallPrompt loungeId={b.loungeId} /></div>
      {!waiting && <Dock>
        <a className={buttonVariants({ size: "cta" })} download="mad-beauty-visit.ics" href={calendarFile(b.id, bookingName(s, b), [lounge.name, lounge.address].filter(Boolean).join(", "), toMs(b.day, startOf(b)), toMs(b.day, endOf(b)))}>{t("Add to calendar", "Idagdag sa calendar")}</a>
      </Dock>}
    </main>
  );
}
