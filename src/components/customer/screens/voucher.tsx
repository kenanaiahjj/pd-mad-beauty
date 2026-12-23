"use client";

import { Minus, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { balance, makeVoucher, peso } from "@/lib/demo/rules";
import { stamp } from "@/lib/demo/time";
import type { Voucher } from "@/lib/demo/types";
import { Dock } from "../dock";
import { Panel, Screen } from "../screen";
import { useMe } from "../use-me";
import { VoucherCode } from "../voucher-code";
import { VoucherTicket } from "../voucher-ticket";

/** Choosing the amount, then the finished ticket at ?code=. */
export function VoucherScreen() {
  const { s, me } = useMe();
  const code = useSearchParams().get("code");
  const made = s.vouchers.find((v) => v.code === code && v.customerId === me.id);
  return made ? <Ready key={made.code} v={made} /> : <Make />;
}

const step = (i: number) => ({ "--i": i }) as React.CSSProperties;

function Ready({ v }: { v: Voucher }) {
  const { s, lang, t } = useMe();
  const [open, setOpen] = useState(false);
  const active = v.status === "active";
  const counter = ["locked", "awaiting_approval"].includes(v.status);
  return (
    <main className="min-h-dvh overflow-x-clip pt-[max(env(safe-area-inset-top),16px)] pb-40">
      <div className="flex px-4">
        <Link href="/wallet" aria-label={t("Close", "Isara")} className={buttonVariants({ variant: "outline", size: "icon" })}><X strokeWidth={1.6} /></Link>
      </div>
      <VoucherTicket value={v.value} glass label="Voucher" enter={v.code} className="mx-auto mt-[min(12dvh,6rem)] w-[min(18rem,76vw)]" />
      <div className="px-5 pt-16 text-center">
        <h1 style={step(12)} className="display rise">{active ? t("Your voucher is ready", "Handa na ang voucher mo") : counter ? t("At the counter", "Nasa counter") : t("This voucher is closed", "Sarado na ang voucher na ito")}</h1>
        {active && (
          <p style={step(13)} className="rise pt-2 text-balance text-muted-foreground">
            {t("One use, until", "Isang gamit, hanggang")} {stamp(v.expires, lang)}.
            {v.value > s.settings.approvalAbove && t(" Needs a manager’s approval.", " Kailangan ng approval ng manager.")}
          </p>
        )}
      </div>
      <Dock>
        {active ? <Button size="cta" onClick={() => setOpen(true)}>{t("Show code", "Ipakita ang code")}</Button> : <Link href="/wallet" className={buttonVariants({ size: "cta" })}>{t("Back to wallet", "Bumalik sa wallet")}</Link>}
      </Dock>
      <VoucherCode voucher={v} open={open && active} onOpenChange={setOpen} />
    </main>
  );
}

function Make() {
  const { s, me, t } = useMe();
  const router = useRouter();
  const unit = s.settings.voucherStep;
  const [steps, setSteps] = useState(1);
  const points = balance(s, me.id);
  const value = unit * steps;
  const cost = Math.ceil(value / s.settings.pointValue);
  const most = Math.floor((points * s.settings.pointValue) / unit);
  function make() {
    const made = act((st, at) => makeVoucher(st, at, me.id, value));
    if (!made.ok) return;
    setSteps(1);
    router.replace(`/voucher?code=${made.value}`);
  }
  return (
    <Screen back="/wallet" backLabel="Wallet" title={t("New voucher", "Bagong voucher")}>
      {!me.verified || most < 1 ? (
        <Panel className="flex flex-col gap-4">
          <p>{me.verified ? t(`You need ${Math.ceil(unit / s.settings.pointValue)} points for a ${peso(unit)} voucher. You have ${points}.`, `Kailangan mo ng ${Math.ceil(unit / s.settings.pointValue)} points para sa ${peso(unit)} voucher. May ${points} ka.`) : t("Verify your email first.", "I-verify muna ang email mo.")}</p>
          <Link href="/wallet" className={buttonVariants({ variant: "secondary" })}>{t("Back to wallet", "Bumalik sa wallet")}</Link>
        </Panel>
      ) : (
        <>
          <div className="px-4 pb-2">
            <VoucherTicket value={value} label="Voucher" />
          </div>
          <Panel className="flex items-center justify-between py-4" role="group" aria-label={t("Amount", "Halaga")}>
              <Button variant="secondary" size="icon" className="size-13" aria-label={t("Less", "Bawasan")} disabled={steps <= 1} onClick={() => setSteps(steps - 1)}><Minus strokeWidth={1.6} /></Button>
              <p aria-live="polite" className="text-center tabular-nums"><span className="sr-only">{peso(value)}, </span><span className="title block">{cost.toLocaleString("en-PH")} points</span><span className="block text-sm text-muted-foreground">{t(`You have ${points.toLocaleString("en-PH")}`, `May ${points.toLocaleString("en-PH")} ka`)}</span></p>
              <Button variant="secondary" size="icon" className="size-13" aria-label={t("More", "Dagdagan")} disabled={steps >= most} onClick={() => setSteps(steps + 1)}><Plus strokeWidth={1.6} /></Button>
          </Panel>
          <p className="px-5 pt-5 text-center text-[15px] text-muted-foreground">
            {t(`One use within ${s.settings.voucherHours} hours. Unused points come back.`, `Isang gamit sa loob ng ${s.settings.voucherHours} oras. Babalik ang points kung hindi magamit.`)}
            {value > s.settings.approvalAbove && t(" Needs a manager’s approval.", " Kailangan ng approval ng manager.")}
          </p>
          <Dock>
            <Button size="cta" onClick={make}>{t("Make voucher", "Gumawa ng voucher")}</Button>
          </Dock>
        </>
      )}
    </Screen>
  );
}
