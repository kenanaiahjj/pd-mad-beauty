"use client";

import { Logo } from "@/components/logo";
import { BadgeCheck, ChevronRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { memberCode, Qr } from "@/components/qr";
import { balance, memberNumber, peso, worth } from "@/lib/demo/rules";
import { cn } from "@/lib/utils";
import { AuraLight } from "./aura-light";
import { lean, Swap, usePointsArriving } from "./motion";
import { useMe } from "./use-me";

/** The member card. On Home it carries a small QR and opens the wallet, where the QR is large enough to scan easily. */
export function MemberCard({ home = false, covered = false }: { home?: boolean; /** Hides the QR while another code is being shown, so the wrong one can't be scanned. */ covered?: boolean }) {
  const { s, me, t } = useMe();
  const [hidden, setHidden] = useState(false);
  const points = balance(s, me.id);
  const { card, figure } = usePointsArriving(me.id, points, hidden);
  const need = Math.ceil(s.settings.voucherStep / s.settings.pointValue);
  const short = need - points;
  const owner = "flex h-11 min-w-0 items-center gap-1 px-1 text-[17px] font-medium";
  const verified = me.verified && <BadgeCheck role="img" aria-label={t("Verified", "Beripikado")} className="size-4.5 shrink-0" strokeWidth={1.6} />;
  const code = <Qr value={memberCode(me.id)} label={t("Your member QR code", "Ang member QR code mo")} className={home ? "size-18" : cn("size-40 transition-opacity duration-200", covered && "opacity-0")} />;
  const total = (
    <p className={cn("font-heading leading-none font-medium tracking-[-0.03em] tabular-nums", points > 99_999 ? "text-[38px]" : home ? "text-[48px]" : "text-[52px]")}>
      <Swap value={hidden}><span key={`${hidden} ${points}`} ref={figure} className="aura-figure">{hidden ? "••••" : points.toLocaleString("en-PH")}</span></Swap>
    </p>
  );
  const eye = (
    <button
      type="button"
      aria-pressed={hidden}
      aria-label={t("Hide balance", "Itago ang balanse")}
      onClick={() => setHidden(!hidden)}
      className={cn("grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[scale] duration-150 active:scale-[0.94] outline-none *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150", !home && "-mr-2 -mb-2")}
    >
      <Eye strokeWidth={1.6} className={cn(hidden && "scale-75 opacity-0")} />
      <EyeOff strokeWidth={1.6} className={cn(!hidden && "scale-75 opacity-0")} />
    </button>
  );
  if (home)
    return (
      // Kept short, so the next visit and the lounges show without scrolling
      <div ref={card} {...lean} className="aura lean rounded-3xl text-white [--pool-y:114%] [--pool:60%]">
        <AuraLight />
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 pl-1">
              <Link href="/wallet" aria-label={`${t("Open your wallet", "Buksan ang wallet")}${me.verified ? `, ${t("verified", "beripikado")}` : ""}`} className={`${owner} -mt-2 -ml-1 rounded-full outline-none transition-[scale] duration-150 active:scale-[0.97]`}>
                <span className="truncate">{me.name}</span>
                {verified}
                <ChevronRight className="size-4 shrink-0" />
              </Link>
              <div className="flex items-center gap-1">{total}{eye}</div>
              <p className="pt-0.5 text-[15px] leading-snug text-white/80">MAD Points{!hidden && `, ${t("worth", "halagang")} ${peso(worth(s, points))}`}</p>
            </div>
            <span className="shrink-0 rounded-xl bg-white p-2">{code}</span>
          </div>
          <Link href={me.verified && short <= 0 ? "/voucher" : "/wallet"} className="aura-glass mt-4 flex min-h-12 items-center justify-center rounded-full px-5 py-2 text-center text-[15px] leading-tight font-medium text-balance transition-[scale] duration-150 active:scale-[0.97]">
            {/* Fills up on the way to the next voucher */}
            {me.verified && short > 0 && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-white/14" style={{ width: `${(points / need) * 100}%` }} />}
            <span className="relative">
              {!me.verified
                ? t("Verify your email to use points", "I-verify ang email para magamit ang points")
                : short > 0
                  ? t(`${short.toLocaleString("en-PH")} points to a ${peso(s.settings.voucherStep)} voucher`, `${short.toLocaleString("en-PH")} points na lang, may ${peso(s.settings.voucherStep)} voucher ka na`)
                  : t("Use your points", "Gamitin ang points mo")}
            </span>
          </Link>
        </div>
      </div>
    );
  return (
    <div ref={card} {...lean} className="aura flex flex-col gap-4 rounded-3xl p-5 text-white">
      <AuraLight />
      <div className="flex items-start justify-between gap-4">
        <span className={`${owner} -mt-1.5`}><span className="truncate">{me.name}</span>{verified}</span>
        <Logo className="mt-1 mr-1 w-18 shrink-0" />
      </div>
      <div className="flex flex-col items-center gap-2.5 rounded-2xl bg-white px-5 pt-5 pb-3.5 text-foreground">
        {code}
        <p className="text-center text-sm text-balance text-muted-foreground">
          <span className="block text-base font-medium text-foreground tabular-nums">{memberNumber(me)}</span>
          {t("Show at the counter to earn 1 point per", "Ipakita sa counter para sa 1 point bawat")} {peso(s.settings.pesosPerPoint)}
        </p>
      </div>
      <div className="flex items-end justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="pb-1 text-[15px] text-white/80">MAD Points</p>
          {total}
          <p className="pt-1.5 text-[15px] text-white/80"><Swap value={hidden}>{hidden ? <>&nbsp;</> : `${t("Worth", "Halagang")} ${peso(worth(s, points))}`}</Swap></p>
        </div>
        {eye}
      </div>
    </div>
  );
}
