"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { run } from "@/lib/demo/store";
import { act } from "@/lib/demo/act";
import { bookingName, cancelBooking, getLounge, getService, recordPrompt, payFee, peso, whoDoes } from "@/lib/demo/rules";
import { clock, countdown, dateLabel } from "@/lib/demo/time";
import type { Method } from "@/lib/demo/types";
import { feeOutcome } from "../fee-outcome";
import { Dock } from "../dock";
import { canRebook, rebookHref } from "../book-again";
import { Line, Panel, Screen } from "../screen";
import { useMe } from "../use-me";
import { NotFound } from "./not-found";

export function PayScreen() {
  const { s, now, me, lang, t } = useMe();
  const router = useRouter();
  const id = useSearchParams().get("id");
  const [cancelling, setCancelling] = useState(false);
  const [method, setMethod] = useState<Method>("GCash");
  const b = s.bookings.find((x) => x.id === id && x.customerId === me.id);
  const pendingId = b?.status === "pending_fee" ? b.id : null;
  useEffect(() => {
    if (pendingId) run((state, at) => recordPrompt(state, at, pendingId));
  }, [pendingId]);
  if (!b) return <NotFound />;

  if (b.status !== "pending_fee") {
    const lapsed = b.reason === "Fee not paid in time";
    return (
      <Screen back="/visits" backLabel={t("Visits", "Mga visit")} title={lapsed ? t("That time was", "Ang oras ay") : t("Nothing left", "Wala nang")} accent={lapsed ? t("released", "na-release na") : t("to pay", "babayaran")}>
        <Panel>{lapsed ? t(`The ${s.settings.holdMinutes} minutes to pay ran out. You were not charged.`, `Naubos ang ${s.settings.holdMinutes} minuto para magbayad. Wala kang binayaran.`) : bookingName(s, b)}</Panel>
        <Dock>
          <Link href={lapsed ? (canRebook(s, b) ? rebookHref(b) : "/book") : `/visit?id=${b.id}`} className={buttonVariants({ size: "cta" })}>{lapsed ? t("Choose a new time", "Pumili ng bagong oras") : t("See this visit", "Tingnan ang visit")}</Link>
        </Dock>
      </Screen>
    );
  }

  const total = b.lines.reduce((sum, line) => sum + line.price, 0);
  const { freeCancelHours, earlyOutcome, lateOutcome, noShowOutcome } = s.settings;
  const credit = Math.min(me.credit, b.fee);
  const left = b.fee - credit;
  const failed = s.payments.some((p) => p.bookingId === b.id && p.status === "failed");
  return (
    <Screen turn="forward" back={() => router.push(`/visit?id=${b.id}`)} backLabel={t("Back", "Bumalik")} title={t("Reservation fee", "Reservation fee")}>
      <div className="flex flex-col gap-2">
        {failed && <p role="alert" className="reveal mx-4 rounded-3xl bg-bad px-5 py-4 text-bad-foreground">{t("Payment didn’t go through. Try again.", "Hindi natuloy ang bayad. Subukan ulit.")}</p>}
        <Panel>
          <div className="flex items-center justify-between gap-4 pb-5">
            <span className="font-heading text-[2.5rem] leading-none font-medium tracking-[-0.03em] tabular-nums">{peso(left)}</span>
            <span className="text-right text-sm text-muted-foreground">
              {t("Held for", "Nakareserba nang")}
              <span role="timer" className="block text-[17px] leading-snug font-medium text-foreground tabular-nums">{countdown(b.holdUntil - now)}</span>
            </span>
          </div>
          <div className="flex flex-col gap-3 border-t pt-5">
            <h2 className="title">{getLounge(s, b.loungeId).name}<span className="block pt-0.5 text-[15px] font-normal tracking-normal text-muted-foreground">{dateLabel(b.day, lang)}</span></h2>
            {b.lines.map((line) => <Line key={line.id} label={<span className="font-medium">{getService(s, line.serviceId).name}</span>} detail={whoDoes(s, b.loungeId, line.staffId)}>{clock(line.start)}</Line>)}
          </div>
          <div className="mt-5 flex flex-col gap-2 border-t pt-5">
            <Line label={t("Estimated total", "Tinatayang kabuuan")}>{peso(total)}</Line>
            {credit > 0 && <Line label={t("Store credit", "Store credit")}>{peso(-credit)}</Line>}
            <Line label={t("Pay at the lounge", "Babayaran sa lounge")}>{peso(Math.max(0, total - b.fee))}</Line>
          </div>
        </Panel>
        {left > 0 && (
          <Panel>
            <h2 className="title pb-4">{t("Pay with", "Magbayad gamit ang")}</h2>
            <ToggleGroup aria-label={t("Pay with", "Magbayad gamit ang")} variant="slot" value={[method]} onValueChange={(v) => v[0] && setMethod(v[0] as Method)} className="grid w-full grid-cols-3">
              {(["GCash", "Maya", "QR Ph"] as const).map((m) => <ToggleGroupItem key={m} value={m} className="h-13">{m}</ToggleGroupItem>)}
            </ToggleGroup>
          </Panel>
        )}
        <section className="flex flex-col gap-1.5 px-9 pt-5 text-[15px] text-muted-foreground">
          <h2 className="pb-1 font-medium text-foreground">{t("If plans change", "Kung magbago ang plano")}</h2>
          <Line label={t(`Move ${freeCancelHours}h or more before`, `Ilipat ${freeCancelHours}h o higit pa bago`)}>{t("Free", "Libre")}</Line>
          <Line label={t(`Cancel ${freeCancelHours}h or more before`, `I-cancel ${freeCancelHours}h o higit pa bago`)}>{feeOutcome(earlyOutcome, lang)}</Line>
          {lateOutcome === noShowOutcome ? (
            <Line label={t("Cancel later or miss it", "Mas huli o hindi dumating")}>{feeOutcome(lateOutcome, lang)}</Line>
          ) : (
            <>
              <Line label={t("Cancel later", "Mas huling i-cancel")}>{feeOutcome(lateOutcome, lang)}</Line>
              <Line label={t("Miss the visit", "Hindi dumating")}>{feeOutcome(noShowOutcome, lang)}</Line>
            </>
          )}
        </section>
        <div className="flex justify-center px-4 pt-3">
          <Button variant="ghost" className="h-11 text-muted-foreground" onClick={() => setCancelling(true)}>{t("Cancel booking", "I-cancel ang booking")}</Button>
        </div>
      </div>
      <ConfirmDialog open={cancelling} onOpenChange={setCancelling} title={t("Cancel this booking?", "I-cancel ang booking na ito?")} note={t("Your time goes to someone else. You haven’t been charged.", "Mapupunta sa iba ang oras mo. Wala ka pang binayaran.")} action={t("Cancel booking", "I-cancel ang booking")} onConfirm={() => { if (act((st, at) => cancelBooking(st, at, b.id, "customer")).ok) router.replace("/visits"); }} />
      <Dock>
        <Button size="cta" onClick={() => {
          if (left) router.replace(`/asbir-pay?${new URLSearchParams({ id: b.id, method })}`);
          else if (act((st, at) => payFee(st, at, b.id, method)).ok) router.replace(`/booked?id=${b.id}`);
        }}>
          {left ? t(`Pay ${peso(left)}`, `Bayaran ang ${peso(left)}`) : t("Use store credit", "Gamitin ang store credit")}
        </Button>
        <p className="pt-2.5 text-center text-xs text-muted-foreground">{t("Preview. No real payment.", "Preview lang. Walang totoong bayad.")}</p>
      </Dock>
    </Screen>
  );
}
