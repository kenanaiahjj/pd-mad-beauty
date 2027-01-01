"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BookingStatusBadge, FEE, FIL_FEE } from "@/components/booking-status";
import { TimePicker } from "@/components/time-picker";
import { LoungeMark } from "@/components/lounge-mark";
import { ProductImage } from "@/components/product-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { act } from "@/lib/demo/act";
import { awayWhy, bookingName, cancelBooking, getLounge, getService, getStaff, hasLeft, isDrip, isFreeToChange, milestones, moveSlots, paidLeft, peso, reschedule, serviceImage, startOf, submitHealth, whoDoes } from "@/lib/demo/rules";
import { clock, dateLabel, HOUR, stamp, toMs } from "@/lib/demo/time";
import { canRebook, rebookHref } from "../book-again";
import { Dock } from "../dock";
import { feeOutcome } from "../fee-outcome";
import { Gem } from "../gem";
import { HealthForm } from "../health-form";
import { LoungeContact, noTimes } from "../lounge-contact";
import { MilestoneReached } from "../milestones";
import type { Turn } from "../motion";
import { Line, Panel, Screen } from "../screen";
import { useMe } from "../use-me";
import { NotFound } from "./not-found";

export function VisitScreen() {
  const { s, now, me, lang, t } = useMe();
  const query = useSearchParams();
  const id = query.get("id");
  const b = s.bookings.find((x) => x.id === id && x.customerId === me.id);
  const [mode, setMode] = useState<"view" | "move" | "health">(query.get("move") === "1" ? "move" : "view");
  // Next.js keeps a page's state after leaving it, so the next visit here starts where its link says
  const first = query.get("move") === "1" ? "move" : "view";
  useEffect(() => () => setMode(first), [first]);
  const [turn, setTurn] = useState<Turn>();
  const [cancelling, setCancelling] = useState(false);
  const [day, setDay] = useState(b && b.day > s.day ? b.day : s.day);
  const [start, setStart] = useState<number | null>(null);
  if (!b) return <NotFound />;

  function go(next: typeof mode) {
    setTurn(next === "view" ? "back" : "forward");
    setMode(next);
    window.scrollTo(0, 0);
  }

  const free = isFreeToChange(s, now, b);
  const started = toMs(b.day, startOf(b)) <= now;
  const canChange = ["pending_fee", "pending_review", "confirmed"].includes(b.status);
  const needsForm = isDrip(s, b.lines.map((l) => l.serviceId)) && !b.health && canChange;
  const earned = s.ledger.filter((e) => e.bookingId === b.id && e.kind === "earn").reduce((n, e) => n + e.points, 0);
  const milestone = milestones(s, me.id).reached.find((m) => m.booking.id === b.id);
  const payments = s.payments.filter((p) => p.bookingId === b.id && p.status === "paid");

  if (mode === "health")
    return (
      <Screen step={mode} turn={turn} back={() => go("view")} backLabel={t("Back", "Bumalik")} title={t("Health questions", "Mga tanong sa kalusugan")}>
        <HealthForm button={t("Send", "Ipadala")} onSend={(h) => act((st) => submitHealth(st, b.id, h), t("Sent to the nurse", "Naipadala sa nurse")).ok && go("view")} />
      </Screen>
    );

  if (mode === "move" && canChange && free && b.status !== "pending_fee") {
    const slots = moveSlots(s, now, b, day, {}, me.id);
    const chosen = start !== null && slots.includes(start) ? start : null;
    // The same people come along, so say who is missing
    const off = [...new Set(b.lines.map((l) => getStaff(s, l.staffId)).filter((x) => awayWhy(s, x, day) === "Day off").map((x) => x.name.split(" ")[0]))];
    return (
      <Screen step={mode} turn={turn} back={() => go("view")} backLabel={t("Back", "Bumalik")} title={t("Move to", "Ilipat sa")} accent={chosen === null ? dateLabel(day, lang) : `${dateLabel(day, lang)}, ${clock(chosen)}`}>
        <div className="px-4"><TimePicker daysClassName="-mx-4 w-[calc(100%+2rem)] px-4" from={s.day} day={day} onDay={setDay} slots={slots} start={chosen} onStart={setStart} lang={lang} empty={b.lines.some((l) => hasLeft(getStaff(s, l.staffId), day)) ? t("Call the lounge to move this visit. Your staff member is not available.", "Tawagan ang lounge para ilipat ang visit. Hindi available ang staff mo.") : off.length ? t(`${off.join(" and ")} ${off.length > 1 ? "are" : "is"} off on this day. Try another.`, `Day off ni ${off.join(" at ni ")} sa araw na ito. Subukan ang iba.`) : noTimes(getLounge(s, b.loungeId), day, t)} /></div>
        <Dock>
          <Button size="cta" disabled={chosen === null} onClick={() => act((st, at) => reschedule(st, at, b.id, day, chosen!, "customer"), t("Your visit has moved", "Nailipat na ang visit mo")).ok && go("view")}>{t("Move my visit", "Ilipat ang visit")}</Button>
        </Dock>
      </Screen>
    );
  }

  return (
    <Screen step={mode} turn={turn} back="/visits" backLabel={t("Visits", "Mga visit")} title={`${dateLabel(b.day, lang)},`} accent={clock(startOf(b))}>
      <div className="flex flex-col gap-2">
        {milestone && <MilestoneReached id={b.id} visits={milestone.visits} earned={earned} />}
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-5">
            <div className="flex min-w-0 items-center gap-3.5"><LoungeMark seal lounge={getLounge(s, b.loungeId)} /><h2 className="title">{getLounge(s, b.loungeId).name}</h2></div>
            {b.status === "confirmed" ? <span className="text-sm text-muted-foreground tabular-nums">{b.id}</span> : <BookingStatusBadge lang={lang} status={b.status} />}
          </div>
          <div className="flex flex-col gap-3">
          {b.lines.map((l) => (
            <div key={l.id} className="flex items-center gap-4">
              <ProductImage name={serviceImage(getService(s, l.serviceId))} sizes="56px" className="size-14 shrink-0 rounded-lg" />
              <Line className="grow" label={<span className="font-medium">{getService(s, l.serviceId).name}</span>} detail={whoDoes(s, b.loungeId, l.staffId)}>{clock(l.start)}</Line>
            </div>
          ))}
          </div>
          <Line label={t("Estimated total", "Tinatayang kabuuan")} detail={b.status === "confirmed" ? undefined : b.id} className="mt-5 border-t pt-5">{peso(b.lines.reduce((sum, l) => sum + l.price, 0))}</Line>
        </Panel>
        {earned > 0 && !milestone && (
          <Panel className="flex items-center gap-5 py-5">
            <Gem className="size-16 shrink-0">{`+${earned.toLocaleString("en-PH")}`}</Gem>
            <p className="font-medium">{t(`You earned ${earned.toLocaleString("en-PH")} points`, `Nakakuha ka ng ${earned.toLocaleString("en-PH")} points`)}</p>
          </Panel>
        )}
        {needsForm && (
          <Panel className="flex items-center justify-between gap-4">
            <p><span className="block font-medium">{t("Health questions", "Mga tanong sa kalusugan")}</span><span className="block text-sm text-muted-foreground">{t("Needed to confirm", "Kailangan para ma-confirm")}</span></p>
            <Button className="h-11 px-5" onClick={() => go("health")}>{t("Answer", "Sagutan")}</Button>
          </Panel>
        )}
        {payments.length > 0 && (
          <Panel>
            <h2 className="title pb-3">{t("Fee receipt", "Resibo ng fee")}</h2>
            {payments.map((p) => (
              <div key={p.id} className="py-1.5">
                <p className="flex justify-between"><span>{p.method}</span><span className="tabular-nums">{peso(p.amount)}</span></p>
                <p className="text-sm text-muted-foreground">{stamp(p.at, lang)}, {p.id}</p>
                {p.refunds.map((r) => <p key={r.at} className="flex justify-between pt-1"><span>{t("Refund to", "Refund sa")} {r.to}</span><span className="tabular-nums">{peso(-r.amount)}</span></p>)}
              </div>
            ))}
            {b.feeStatus === "partly_refunded" && <p>{t("Remaining fee", "Natitirang bayad")} · {peso(paidLeft(s, b.id))}</p>}
            {b.feeStatus === "credited" && paidLeft(s, b.id) > 0 && <p>{t("Unused credit", "Natitirang credit")} · {peso(b.creditRemaining ?? paidLeft(s, b.id))}</p>}
            {b.feeStatus === "forfeited" && <p>{t("Fee kept", "Hindi ibinalik")} · {peso(b.forfeitedAmount ?? b.fee)}</p>}
            <p className="text-sm text-muted-foreground">{b.feeStatus === "paid" && b.status !== "completed" ? t("Comes off your bill", "Ibabawas sa bill mo") : (lang === "fil" ? FIL_FEE : FEE)[b.feeStatus]}</p>
          </Panel>
        )}
        <LoungeContact named={false} lounge={getLounge(s, b.loungeId)} />
        {canChange && (
          <Panel className="flex flex-col gap-4">
            <p className="text-[15px] text-muted-foreground">
              {free ? `${t("Free changes until", "Libreng pagbabago hanggang")} ${stamp(toMs(b.day, startOf(b)) - s.settings.freeCancelHours * HOUR, lang)}` : started ? t("This visit’s time has come. Call the lounge to change it.", "Oras na ng visit na ito. Tawagan ang lounge para baguhin ito.") : t("Too late to move online. Call the lounge.", "Hindi na maililipat online. Tawagan ang lounge.")}
            </p>
            <div className="flex gap-2 empty:hidden">
              {free && b.status !== "pending_fee" && <Button variant="secondary" className="h-13 flex-1 text-base" onClick={() => go("move")}>{t("Move", "Ilipat")}</Button>}
              {!started && <Button variant="ghost" className="h-13 flex-1 text-base" onClick={() => setCancelling(true)}>{t("Cancel", "I-cancel")}</Button>}
            </div>
          </Panel>
        )}
      </div>
      {b.status === "pending_fee" && <Dock><Link href={`/pay?id=${b.id}`} className={buttonVariants({ size: "cta" })}>{t(`Pay the ${peso(b.fee)} fee`, `Bayaran ang ${peso(b.fee)} fee`)}</Link></Dock>}
      {!canChange && b.status !== "checked_in" && canRebook(s, b) && <Dock><Link href={rebookHref(b)} className={buttonVariants({ size: "cta" })}>{t("Rebook", "I-book ulit")}</Link></Dock>}
      <Dialog open={cancelling} onOpenChange={setCancelling}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Cancel this visit?", "I-cancel ang visit na ito?")}</DialogTitle>
            <DialogDescription>
              {!["paid", "partly_refunded"].includes(b.feeStatus)
                ? bookingName(s, b)
                : `${t("Reservation fee", "Bayad sa reservation")} ${peso(paidLeft(s, b.id))} · ${feeOutcome(free ? s.settings.earlyOutcome : s.settings.lateOutcome, lang)}`}
            </DialogDescription>
          </DialogHeader>
          <Button
            variant="destructive"
            size="cta"
            className="shadow-none"
            onClick={() => {
              act((st, at) => cancelBooking(st, at, b.id, "customer"), t("Visit cancelled", "Na-cancel ang visit"));
              setCancelling(false);
            }}
          >
            {t("Cancel visit", "I-cancel ang visit")}
          </Button>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
