"use client";

import Link from "next/link";
import { memberCode, Qr } from "@/components/qr";
import { Button, buttonVariants } from "@/components/ui/button";
import { balance, bookingName, codeWaiting, getLounge, memberNumber, peso, sendCode } from "@/lib/demo/rules";
import { act } from "@/lib/demo/act";
import { fullDate, dayOf, stamp } from "@/lib/demo/time";
import type { LedgerEntry } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { MemberCard } from "../member-card";
import { Panel } from "../screen";
import { TabBar } from "../tab-bar";
import { useMe } from "../use-me";
import { VerifyEmail } from "../verify-email";
import { useState } from "react";

export function WalletScreen() {
  const { s, me, lang, t } = useMe();
  const [verifying, setVerifying] = useState(false);
  const vouchers = s.vouchers.filter((v) => v.customerId === me.id && ["active", "locked", "awaiting_approval"].includes(v.status));
  const need = Math.ceil(s.settings.voucherStep / s.settings.pointValue);
  const short = need - balance(s, me.id);
  const history = s.ledger.filter((e) => e.customerId === me.id).sort((a, b) => b.at - a.at);

  function name(e: LedgerEntry) {
    const v = s.vouchers.find((x) => x.code === e.voucherCode);
    if (e.kind === "welcome") return t("Welcome points", "Panimulang points");
    if (e.kind === "voucher") return v?.scenario === "a" ? t(`${peso(v.value)} off at the counter`, `${peso(v.value)} bawas sa counter`) : t(`Made a ${peso(v?.value ?? 0)} voucher`, `Gumawa ng ${peso(v?.value ?? 0)} voucher`);
    if (e.kind === "returned") return t("Voucher points returned", "Ibinalik ang voucher points");
    if (e.kind === "correction") return t("Corrected by the lounge", "Itinama ng lounge");
    if (e.kind === "expired") return t("Points expired", "Nag-expire ang points");
    const b = s.bookings.find((x) => x.id === e.bookingId);
    return b ? bookingName(s, b) : t("Visit", "Visit");
  }

  return (
    <main className="min-h-dvh pt-[max(env(safe-area-inset-top),44px)] pb-32">
      <h1 className="display px-5 pb-5">Wallet</h1>
      <div className="px-4 pb-2"><MemberCard /></div>
      {/* They run out in a day, so they come before everything else */}
      {vouchers.length > 0 && (
        <div className="flex flex-col gap-2 pb-2">
          {vouchers.map((v) => (
            <Panel key={v.code}>
              <div className="flex items-start justify-between gap-4">
                <h2>
                  <span className="block font-heading text-[40px] leading-none font-medium tracking-[-0.03em]">{peso(v.value)}</span>
                  <span className="block pt-2 text-sm text-muted-foreground">{v.scenario === "a" ? t("Discount", "Bawas") : "Voucher"}</span>
                </h2>
                <p className="text-right text-sm text-muted-foreground tabular-nums">
                  {v.status === "active" ? <>{t("One use, until", "Isang gamit, hanggang")}<span className="block text-base text-foreground">{stamp(v.expires, lang)}</span></> : t("At the counter", "Nasa counter")}
                </p>
              </div>
              {v.status === "active" && (
                <div className="mt-5 flex flex-col items-center gap-4 border-t pt-6">
                  <Qr value={v.code} label={t("Voucher QR code", "Voucher QR code")} className="size-40" />
                  <p className="text-lg font-medium tracking-[0.02em]">{v.code}</p>
                </div>
              )}
            </Panel>
          ))}
        </div>
      )}
      <Panel className="flex flex-col items-center text-center">
        <Qr value={memberCode(me.id)} label={t("Your member QR code", "Ang member QR code mo")} className="size-44" />
        <p className="pt-5 font-medium tabular-nums">{memberNumber(me)}</p>
        <p className="pt-0.5 text-sm text-balance text-muted-foreground">{t("Show at the counter to earn", "Ipakita sa counter para makaipon")}</p>
      </Panel>
      <div className="flex flex-col gap-2 pt-2">
        {!me.verified ? (
          <Panel className="flex flex-col gap-4">
            <p>{t("Verify your email to use points", "I-verify ang email para magamit ang points")}</p>
            <Button size="cta" onClick={() => act((st, at) => { if (!codeWaiting(st, at, me.email)) sendCode(st, at, me.email); }).ok && setVerifying(true)}>{t("Send code", "Ipadala ang code")}</Button>
            <VerifyEmail open={verifying} onOpenChange={setVerifying} />
          </Panel>
        ) : short > 0 ? (
          <Panel><p className="text-center">{t(`${short.toLocaleString("en-PH")} more points for a ${peso(s.settings.voucherStep)} voucher`, `${short.toLocaleString("en-PH")} points pa para sa ${peso(s.settings.voucherStep)} voucher`)}</p></Panel>
        ) : (
          <div className="px-4 py-2"><Link href="/voucher" className={buttonVariants({ size: "cta" })}>{t("Make a voucher", "Gumawa ng voucher")}</Link></div>
        )}
        {me.credit > 0 && <Panel className="flex justify-between"><span>{t("Store credit", "Store credit")}</span><span className="tabular-nums">{peso(me.credit)}</span></Panel>}
      </div>
      <Panel className="mt-2 pb-3">
      <h2 className="title">{t("Points history", "Kasaysayan ng points")}</h2>
      <p className="pt-0.5 pb-2 text-sm text-muted-foreground">{t(`Valid ${s.settings.expiryMonths} months after your last visit`, `Valid nang ${s.settings.expiryMonths} buwan mula sa huling visit`)}</p>
      {!history.length && <p className="py-3">{t("No points yet.", "Wala pang points.")}</p>}
      <ul className="divide-y">
        {history.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-4 py-4">
            <span className="min-w-0">
              <span className="block font-medium">{name(e)}</span>
              <span className="block text-sm text-muted-foreground">
                {fullDate(dayOf(e.at), lang)}{e.loungeId && `, ${getLounge(s, e.loungeId).name}`}{e.receipt && `, ${t("receipt", "resibo")} ${e.receipt}`}
              </span>
            </span>
            <span className={cn("text-[17px] font-medium tabular-nums", e.points < 0 && "text-muted-foreground")}>{e.points < 0 ? "−" : "+"}{Math.abs(e.points)}</span>
          </li>
        ))}
      </ul>
      </Panel>
      <TabBar />
    </main>
  );
}
