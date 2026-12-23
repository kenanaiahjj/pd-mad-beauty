"use client";

import { Logo } from "@/components/logo";
import { BadgeCheck, ChevronRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { memberCode, Qr } from "@/components/qr";
import { balance, peso, worth } from "@/lib/demo/rules";
import { cn } from "@/lib/utils";
import { Swap } from "./motion";
import { useMe } from "./use-me";

/** The member card. On Home it carries the QR and opens the wallet; the wallet shows the QR large instead. */
export function MemberCard({ home = false }: { home?: boolean }) {
  const { s, me, t } = useMe();
  const [hidden, setHidden] = useState(false);
  const points = balance(s, me.id);
  const owner = "flex h-11 min-w-0 items-center gap-1 px-1 text-[17px] font-medium";
  const verified = me.verified && <BadgeCheck role="img" aria-label={t("Verified", "Beripikado")} className="size-4.5 shrink-0" strokeWidth={1.6} />;
  return (
    // The QR makes the Home card taller than a card's shape, and Safari would cut it off
    <div className={cn("aura flex flex-col rounded-3xl text-white", !home && "aspect-[1.6]")}>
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
