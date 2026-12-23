"use client";

import { Check, Plus } from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { peso, serviceImage } from "@/lib/demo/rules";
import type { Service } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { lean } from "./motion";
import { useMe } from "./use-me";

/** The one service a lounge puts forward: a slim dark row, lit from the left by a small glowing card. A tap adds it to the visit. */
export function ServiceBanner({ service: x, on, disabled, onToggle }: { service: Service; on: boolean; disabled: boolean; onToggle: () => void }) {
  const { t } = useMe();
  const picture = serviceImage(x);
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onToggle}
      {...lean}
      className="spill mx-4 flex min-h-25 w-[calc(100%-2rem)] cursor-pointer items-center gap-4 rounded-3xl py-3.5 pr-4 pl-5 text-left text-white outline-none transition-[scale] duration-150 active:scale-[0.98] disabled:cursor-default disabled:opacity-60"
    >
      <span className="spill-card relative h-17 w-24 shrink-0 overflow-clip rounded-2xl">
        {/* Our renders melt into the glow. A lounge's own photo fills the card as it is */}
        <ProductImage name={picture} sizes="96px" preload className={cn("size-full rounded-[inherit]", !picture.includes(":") && "origin-[50%_66%] scale-135 bg-transparent object-contain mix-blend-multiply mask-[linear-gradient(90deg,transparent_15%,#000_30%,#000_70%,transparent_85%)]")} />
      </span>
      <span className="min-w-0 grow">
        <span className="block text-[17px] leading-snug font-medium text-balance">{x.name}</span>
        <span className="line-clamp-2 pt-0.5 text-sm leading-snug text-white/70 tabular-nums">{x.about ? t(x.about, x.aboutFil!) : `${t("From", "Mula")} ${peso(x.price)}, ${x.minutes} min`}</span>
      </span>
      <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-150 *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 [&_svg]:size-4.5", on ? "bg-white text-(--wine)" : "bg-white/12")}>
        <Plus strokeWidth={2} className={cn(on && "scale-75 opacity-0")} />
        <Check strokeWidth={2.4} className={cn(!on && "scale-75 opacity-0")} />
      </span>
    </button>
  );
}
