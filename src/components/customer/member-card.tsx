"use client";

import { Logo } from "@/components/logo";
import { BadgeCheck, ChevronRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { memberCode, Qr } from "@/components/qr";
import { balance, memberNumber, peso, worth } from "@/lib/demo/rules";
import { cn } from "@/lib/utils";
import { Swap } from "./motion";
import { useMe } from "./use-me";

/** The member card. On Home it carries a small QR and opens the wallet, where the QR is large enough to scan easily. */
export function MemberCard({ home = false, covered = false }: { home?: boolean; /** Hides the QR while another code is being shown, so the wrong one can't be scanned. */ covered?: boolean }) {
  const { s, me, t } = useMe();
  const [hidden, setHidden] = useState(false);
  const points = balance(s, me.id);
  const owner = "flex h-11 min-w-0 items-center gap-1 px-1 text-[17px] font-medium";
  const verified = me.verified && <BadgeCheck role="img" aria-label={t("Verified", "Beripikado")} className="size-4.5 shrink-0" strokeWidth={1.6} />;
  return (
    <div className="aura flex flex-col rounded-3xl text-white">
      <span className="aura-light" aria-hidden="true" />
      <div className="relative flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          {home ? (
            <Link href="/wallet" aria-label={`${t("Open your wallet", "Buksan ang wallet")}${me.verified ? `, ${t("verified", "beripikado")}` : ""}`} className={`${owner} -mt-1.5 rounded-full outline-none transition-[scale] duration-150 active:scale-[0.97]`}>
              <span className="truncate">{me.name}</span>
              {verified}
              <ChevronRight className="size-4 shrink-0" />
            </Link>
          ) : (
            <span className={`${owner} -mt-1.5`}><span className="truncate">{me.name}</span>{verified}</span>
          )}
          {home ? (
            <span className="shrink-0 rounded-lg bg-white p-2">
              <Qr value={memberCode(me.id)} label={t("Your member QR code", "Ang member QR code mo")} className="size-17" />
            </span>
          ) : (
            <Logo className="mt-1 mr-1 w-18 shrink-0" />
          )}
        </div>
        {!home && (
          <div className="flex flex-col items-center gap-2.5 rounded-2xl bg-white px-5 pt-5 pb-3.5 text-foreground">
            <Qr value={memberCode(me.id)} label={t("Your member QR code", "Ang member QR code mo")} className={cn("size-40 transition-opacity duration-200", covered && "opacity-0")} />
            <p className="text-center text-sm text-muted-foreground">
              <span className="block text-base font-medium text-foreground tabular-nums">{memberNumber(me)}</span>
              {t("Show at the counter to earn", "Ipakita sa counter para makaipon")}
            </p>
          </div>
        )}
        <div className="flex items-end justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="pb-1 text-[15px] text-white/80">MAD Points</p>
            <p className={cn("font-heading leading-none font-medium tracking-[-0.03em] tabular-nums", points > 99_999 ? "text-[34px]" : "text-[44px]")}><Swap value={hidden}>{hidden ? "••••" : points.toLocaleString("en-PH")}</Swap></p>
            <p className="pt-1.5 text-[15px] text-white/80"><Swap value={hidden}>{hidden ? <>&nbsp;</> : `${t("Worth", "Halagang")} ${peso(worth(s, points))}`}</Swap></p>
            {home && <p className="pt-0.5 text-[15px] text-white/80">{t("Earn 1 point per", "1 point bawat")} {peso(s.settings.pesosPerPoint)}</p>}
          </div>
          <button
            type="button"
            aria-pressed={hidden}
            aria-label={t("Hide balance", "Itago ang balanse")}
            onClick={() => setHidden(!hidden)}
            className="-mr-2 -mb-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[scale] duration-150 active:scale-[0.94] outline-none *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 "
          >
            <Eye strokeWidth={1.6} className={cn(hidden && "scale-75 opacity-0")} />
            <EyeOff strokeWidth={1.6} className={cn(!hidden && "scale-75 opacity-0")} />
          </button>
        </div>
      </div>
    </div>
  );
}
