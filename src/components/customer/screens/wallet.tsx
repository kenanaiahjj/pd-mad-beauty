"use client";

import Link from "next/link";
import { Tabs, TabsItem, TabsPanel } from "@/components/fluid/tabs";
import { Qr } from "@/components/qr";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { balance, bookingName, codeWaiting, getLounge, peso, sendCode } from "@/lib/demo/rules";
import { act } from "@/lib/demo/act";
import { fullDate, dayOf, stamp } from "@/lib/demo/time";
import type { LedgerEntry, Voucher } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { MemberCard } from "../member-card";
import { Line, Panel } from "../screen";
import { TabBar } from "../tab-bar";
import { useMe } from "../use-me";
import { VerifyEmail } from "../verify-email";
import { useEffect, useState } from "react";

/** Past this many, the history waits behind a button. */
const RECENT = 5;

export function WalletScreen() {
  const { s, me, lang, t } = useMe();
  const [verifying, setVerifying] = useState(false);
  const [tab, setTab] = useState(0);
  // Next.js keeps a page's state after leaving it. Vouchers run out in a day, so the wallet always opens on them
  useEffect(() => () => setTab(0), []);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  // Kept after closing, so the sheet doesn't empty as it leaves
  const [shown, setShown] = useState<Voucher>();
  const vouchers = s.vouchers.filter((v) => v.customerId === me.id && ["active", "locked", "awaiting_approval"].includes(v.status));
  const showing = open && vouchers.some((v) => v.code === shown?.code && v.status === "active");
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
      <div className="px-4"><MemberCard covered={showing} /></div>
      <Tabs aria-label={t("Vouchers and history", "Mga voucher at kasaysayan")} idPrefix="wallet" selectedIndex={tab} onSelect={setTab} className="mx-4 my-2 grid grid-cols-2 rounded-full bg-fill-strong p-1 [--muted-foreground:var(--foreground)]">
        <TabsItem index={0} label={t("Vouchers", "Mga voucher")} className="h-11 justify-center" />
        <TabsItem index={1} label={t("Points history", "Kasaysayan")} className="h-11 justify-center" />
      </Tabs>
      <TabsPanel idPrefix="wallet" index={0} selectedIndex={tab}>
        <Panel className={vouchers.length ? "pt-3" : undefined}>
          {vouchers.length > 0 && (
            <ul className="divide-y">
              {vouchers.map((v) => (
                <li key={v.code} className="flex min-h-18 items-center justify-between gap-4 py-3">
                  <span className="min-w-0">
                    <span className="block font-medium tabular-nums">{peso(v.value)}{v.scenario === "a" && ` ${t("discount", "bawas")}`}</span>
                    <span className="block text-sm text-muted-foreground tabular-nums">{v.status === "active" ? `${t("Until", "Hanggang")} ${stamp(v.expires, lang)}` : t("At the counter", "Nasa counter")}</span>
                  </span>
                  {v.status === "active" && <Button variant="secondary" className="h-11 shrink-0" aria-label={`${t("Show code", "Ipakita ang code")}, ${peso(v.value)}`} onClick={() => { setShown(v); setOpen(true); }}>{t("Show code", "Ipakita ang code")}</Button>}
                </li>
              ))}
            </ul>
          )}
          {!me.verified ? (
            <>
              <p className="pb-5">{t("Verify your email to use points", "I-verify ang email para magamit ang points")}</p>
              <Button size="cta" onClick={() => act((st, at) => { if (!codeWaiting(st, at, me.email)) sendCode(st, at, me.email); }).ok && setVerifying(true)}>{t("Send code", "Ipadala ang code")}</Button>
              <VerifyEmail open={verifying} onOpenChange={setVerifying} />
            </>
          ) : short > 0 ? (
            <p className={cn(vouchers.length > 0 && "border-t pt-4")}>{t(`${short.toLocaleString("en-PH")} more points for a ${peso(s.settings.voucherStep)} voucher`, `${short.toLocaleString("en-PH")} points pa para sa ${peso(s.settings.voucherStep)} voucher`)}</p>
          ) : (
            <Link href="/voucher" className={buttonVariants({ size: "cta", className: vouchers.length ? "mt-3" : undefined })}>{t("Make a voucher", "Gumawa ng voucher")}</Link>
          )}
        </Panel>
        {me.credit > 0 && <Panel className="mt-2"><Line label={t("Store credit", "Store credit")} className="font-medium">{peso(me.credit)}</Line></Panel>}
      </TabsPanel>
      <TabsPanel idPrefix="wallet" index={1} selectedIndex={tab}>
        <Panel className="pt-5 pb-3">
          <p className="pb-1 text-sm text-muted-foreground">{t(`Valid ${s.settings.expiryMonths} months after your last visit`, `Valid nang ${s.settings.expiryMonths} buwan mula sa huling visit`)}</p>
          {!history.length && <p className="py-3">{t("No points yet.", "Wala pang points.")}</p>}
          <ul className="divide-y">
            {(all ? history : history.slice(0, RECENT)).map((e) => (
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
          {!all && history.length > RECENT && <Button variant="ghost" className="-ml-4 h-11" onClick={() => setAll(true)}>{t("Show all", "Ipakita lahat")}</Button>}
        </Panel>
      </TabsPanel>
      <Dialog open={showing} onOpenChange={setOpen}>
        <DialogContent>
          {shown && (
            <>
              <DialogHeader>
                <DialogTitle>{`${peso(shown.value)} ${shown.scenario === "a" ? t("discount", "bawas") : "voucher"}`}</DialogTitle>
                <DialogDescription>{t("One use, until", "Isang gamit, hanggang")} {stamp(shown.expires, lang)}</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col items-center gap-5 pt-2 pb-4">
                <Qr value={shown.code} label={t("Voucher QR code", "Voucher QR code")} className="size-52" />
                <p className="text-xl font-medium tracking-[0.02em]">{shown.code}</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <TabBar />
    </main>
  );
}
