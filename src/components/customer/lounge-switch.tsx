"use client";

import { Glide } from "@/components/fluid/glide";
import type { Lounge } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { useMe } from "./use-me";

/** Every lounge side by side at the same size, so none sits below another. Scrolls sideways once there are more than fit. */
export function LoungeSwitch({ lounges, value, picked, onChange }: { lounges: Lounge[]; value: string; /** Where the chosen services are, and how many. */ picked: { loungeId: string; count: number }; onChange: (id: string) => void }) {
  const { t } = useMe();
  return (
    <div role="group" aria-label="Lounge" className="overflow-x-auto rounded-full bg-fill-strong p-1 [scrollbar-width:none]">
      <Glide axis="x" radius="rounded-full" marked={lounges.findIndex((l) => l.id === value)} markClassName="bg-card shadow-(--shadow-soft)" className="grid min-w-full grid-flow-col auto-cols-[minmax(max-content,1fr)]">
        {lounges.map((l) => {
          const count = l.id === picked.loungeId ? picked.count : 0;
          return (
            <button
              key={l.id}
              type="button"
              data-glide
              aria-pressed={l.id === value}
              aria-label={`${l.name}${count ? `, ${count} ${t("chosen", "napili")}` : ""}`}
              onClick={(e) => { onChange(l.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}
              className={cn("flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[14.5px] whitespace-nowrap font-medium outline-none transition-[scale,color] duration-150 active:scale-[0.97]", l.id !== value && "text-muted-foreground")}
            >
              <span>{l.name}</span>
              {count > 0 && <span aria-hidden className="size-1.5 rounded-full bg-primary" />}
            </button>
          );
        })}
      </Glide>
    </div>
  );
}
