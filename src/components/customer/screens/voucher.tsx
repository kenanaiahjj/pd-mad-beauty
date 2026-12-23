"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { balance, makeVoucher, peso } from "@/lib/demo/rules";
import { Dock } from "../dock";
import { Swap } from "../motion";
import { Panel, Screen } from "../screen";
import { useMe } from "../use-me";

export function VoucherScreen() {
  const { s, me, t } = useMe();
  const router = useRouter();
  const step = s.settings.voucherStep;
  const [steps, setSteps] = useState(1);
  const points = balance(s, me.id);
  const value = step * steps;
  const cost = Math.ceil(value / s.settings.pointValue);
  const most = Math.floor((points * s.settings.pointValue) / step);
  return (
    <Screen back="/wallet" backLabel="Wallet" title={t("New voucher", "Bagong voucher")}>
      {!me.verified || most < 1 ? (
        <Panel className="flex flex-col gap-4">
          <p>{me.verified ? t(`You need ${Math.ceil(step / s.settings.pointValue)} points for a ${peso(step)} voucher. You have ${points}.`, `Kailangan mo ng ${Math.ceil(step / s.settings.pointValue)} points para sa ${peso(step)} voucher. May ${points} ka.`) : t("Verify your email first.", "I-verify muna ang email mo.")}</p>
          <Link href="/wallet" className={buttonVariants({ variant: "secondary" })}>{t("Back to wallet", "Bumalik sa wallet")}</Link>
        </Panel>
      ) : (
        <>
          <div className="px-4 pb-2">
            <div className="aura flex aspect-[1.6] flex-col justify-between rounded-(--radius-section) p-6 text-white">
              <span className="aura-light" aria-hidden="true" />
              <Logo className="w-18 self-end" />
              <p className="font-heading text-5xl leading-none font-medium tracking-[-0.03em] tabular-nums"><Swap value={value}>{peso(value)}</Swap></p>
            </div>
          </div>
          <Panel className="flex items-center justify-between py-4" role="group" aria-label={t("Amount", "Halaga")}>
              <Button variant="secondary" size="icon" className="size-13" aria-label={t("Less", "Bawasan")} disabled={steps <= 1} onClick={() => setSteps(steps - 1)}><Minus strokeWidth={1.8} /></Button>
              <p aria-live="polite" className="text-center tabular-nums"><span className="sr-only">{peso(value)}, </span><span className="title block">{cost.toLocaleString("en-PH")} points</span><span className="block text-sm text-muted-foreground">{t(`You have ${points.toLocaleString("en-PH")}`, `May ${points.toLocaleString("en-PH")} ka`)}</span></p>
              <Button variant="secondary" size="icon" className="size-13" aria-label={t("More", "Dagdagan")} disabled={steps >= most} onClick={() => setSteps(steps + 1)}><Plus strokeWidth={1.8} /></Button>
          </Panel>
          <p className="px-5 pt-5 text-center text-[15px] text-muted-foreground">
            {t(`One use within ${s.settings.voucherHours} hours. Unused points come back.`, `Isang gamit sa loob ng ${s.settings.voucherHours} oras. Babalik ang points kung hindi magamit.`)}
            {value > s.settings.approvalAbove && t(" Needs a manager’s approval.", " Kailangan ng approval ng manager.")}
          </p>
          <Dock>
            <Button size="cta" onClick={() => act((st, at) => makeVoucher(st, at, me.id, value), t("Your voucher is ready", "Handa na ang voucher mo")).ok && router.replace("/wallet")}>{t("Make voucher", "Gumawa ng voucher")}</Button>
          </Dock>
        </>
      )}
    </Screen>
  );
}
