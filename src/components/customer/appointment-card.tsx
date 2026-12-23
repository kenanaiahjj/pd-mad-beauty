"use client";

import { Check, Clock3, QrCode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LoungeMark } from "@/components/lounge-mark";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/product-image";
import { memberCode, Qr } from "@/components/qr";
import { bookingImage, bookingName, getLounge, startOf } from "@/lib/demo/rules";
import { clock, fullDate, shortDay } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { AuraLight } from "./aura-light";
import { useMe } from "./use-me";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The keepsake on the booked screen. It leans toward the finger and catches the light, and a tap turns it over to the check-in code. With `moment`, BookedMoment brings it in instead of its own entrance. */
export function AppointmentCard({ b, moment = false, playing = false }: { b: Booking; moment?: boolean; playing?: boolean }) {
  const { s, me, lang, t } = useMe();
  const [turned, setTurned] = useState(false);
  const tilt = useRef<HTMLSpanElement>(null);
  const glint = useRef<HTMLSpanElement>(null);
  const waiting = b.status === "pending_review";

  useEffect(() => {
    if (waiting || moment || still()) return;
    const timer = setTimeout(() => navigator.vibrate?.(14), 450);
    return () => clearTimeout(timer);
  }, [waiting, moment]);

  function lean(e: React.PointerEvent<HTMLButtonElement>) {
    if (still()) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) - 0.5;
    const y = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height)) - 0.5;
    tilt.current!.style.transform = `rotateX(${-y * 7}deg) rotateY(${x * 9}deg)`;
    glint.current!.style.opacity = "0.7";
    glint.current!.style.transform = `translateX(${200 + x * 260}%) rotate(14deg)`;
  }
  function rest() {
    tilt.current!.style.transform = "";
    glint.current!.style.opacity = "";
  }

  const face = "aura absolute! inset-0 flex flex-col rounded-[34px] p-2.5 text-left text-white backface-hidden";
  return (
    <>
    <div className={cn("relative mx-auto w-[min(17.5rem,38dvh)] perspective-[1100px]", playing && "pointer-events-none z-30")}>
      <div data-card className={cn("transform-3d", !moment && "deal")}>
          <button
            type="button"
            aria-label={turned
              ? t("Your check-in code. Turn the card back", "Ang check-in code mo. Ibalik ang card")
              : t(`${bookingName(s, b)}. Turn the card over for your check-in code`, `${bookingName(s, b)}. Baliktarin ang card para sa check-in code`)}
            onClick={() => setTurned(!turned)}
            onPointerMove={lean}
            onPointerLeave={rest}
            onPointerUp={(e) => e.pointerType !== "mouse" && rest()}
            onPointerCancel={rest}
            className="block aspect-3/4 w-full cursor-pointer touch-pan-y rounded-[34px] outline-none transform-3d select-none "
          >
            <span ref={tilt} className="block size-full transition-transform duration-300 ease-[var(--curve-out)] transform-3d">
              <span className={cn("relative block size-full transition-transform duration-600 ease-[var(--curve-out)] transform-3d", turned && "rotate-y-180")}>
                <span className={face}>
                  <AuraLight />
                  <ProductImage name={bookingImage(s, b)} sizes="270px" preload className="min-h-0 w-full flex-1 rounded-[24px]" />
                  <LoungeMark seal lounge={getLounge(s, b.loungeId)} className="absolute! top-5 left-5 size-14" />
                  <span className="block px-3 pt-4.5 pb-3">
                    <span className="block truncate text-[15px]">{getLounge(s, b.loungeId).name}</span>
                    <span className="block pt-0.5 font-heading text-[32px] leading-none font-medium tracking-[-0.03em] whitespace-nowrap tabular-nums">{clock(startOf(b))}</span>
                    <span className="block pt-1.5 text-[15px]">{shortDay(b.day, lang)}, {fullDate(b.day, lang)}</span>
                  </span>
                  <span ref={glint} data-glint className="pointer-events-none absolute -inset-y-1/4 -left-1/3 w-1/3 bg-linear-to-r from-transparent via-white/40 to-transparent opacity-0 transition-opacity duration-300" />
                </span>
                <span className={cn(face, "rotate-y-180 items-center justify-center gap-5 text-center")}>
                  <AuraLight />
                  <span className="rounded-[26px] bg-white p-4.5"><Qr value={memberCode(me.id)} label="" className="size-36" /></span>
                  <span className="text-[17px] font-medium">{t("Show this when you arrive", "Ipakita pagdating mo")}</span>
                </span>
              </span>
            </span>
          </button>
      </div>
      <span data-stamp aria-hidden="true" className={cn(!moment && "stamp", "pointer-events-none absolute -top-3 -right-3 grid size-14 place-items-center rounded-full border-4 border-background text-white transition-opacity duration-200", waiting ? "bg-(--wine-mid)" : "bg-primary", turned && "opacity-0")}>
        {waiting ? <Clock3 strokeWidth={2} className="size-6" /> : <Check strokeWidth={2.4} className="size-6.5" />}
      </span>
    </div>
    {/* The card turns on a tap too, but nothing on it says so */}
    <Button variant="outline" className="rise mx-auto mt-5 flex h-11" style={{ "--i": 11 } as React.CSSProperties} onClick={() => setTurned(!turned)}>
      {!turned && <QrCode data-icon="inline-start" />}
      {turned ? t("Back to the card", "Bumalik sa card") : t("My check-in code", "Ang check-in code ko")}
    </Button>
    </>
  );
}
