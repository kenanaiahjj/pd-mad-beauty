"use client";

import Link from "next/link";
import { ProductImage } from "@/components/product-image";
import { bookingImage, bookingName, getLounge, getService, getStaff, canCombine, peso } from "@/lib/demo/rules";
import type { Booking, State } from "@/lib/demo/types";
import { useMe } from "./use-me";

/** Same services, same staff. Only the time is left to choose. */
export const rebookHref = (b: Booking) => `/book?rebook=${b.id}`;

/** Online bookings have a size limit, and only some lounges go together. */
export const canRebook = (s: State, b: Booking) => b.lines.length <= s.settings.onlineMax && canCombine(s, b.lines.map((l) => l.serviceId));

export function BookAgain() {
  const { s, me, t } = useMe();
  const seen = new Set<string>();
  const past = s.bookings
    .filter((b) => b.customerId === me.id && b.status === "completed" && canRebook(s, b))
    .sort((a, b) => b.day.localeCompare(a.day))
    .filter((b) => {
      const key = b.lines.map((l) => l.serviceId + l.staffId).join();
      return !seen.has(key) && seen.add(key);
    })
    .slice(0, 4);
  if (!past.length) return null;
  return (
    <section className="pt-8 pb-2">
      <h2 className="title px-5 pb-3.5">{t("Book again", "Mag-book ulit")}</h2>
      <div className="flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {past.map((b) => (
          <Link key={b.id} href={rebookHref(b)} className="[--ring-offset:-2px] flex w-54 shrink-0 snap-start flex-col rounded-3xl bg-card p-2 pb-4 transition-[scale] duration-150 active:scale-[0.97]">
            <ProductImage name={bookingImage(s, b)} sizes="200px" className="min-h-42 w-full grow rounded-xl" />
            <span className="flex flex-col px-2 pt-3">
              <span className="leading-snug font-medium">{bookingName(s, b)}</span>
              <span className="text-sm text-muted-foreground">{getLounge(s, b.loungeId).name}, {b.lines.map((l) => getStaff(s, l.staffId).name.split(" ")[0]).join(` ${t("and", "at")} `)}</span>
              <span className="pt-1 text-[15px] text-muted-foreground tabular-nums">{t("From", "Mula")} {peso(b.lines.reduce((n, l) => n + getService(s, l.serviceId).price, 0))}</span>
            </span>
          </Link>
        ))}
      </div>
      <Link href="/visits" className="mx-auto mt-1 flex h-12 w-fit items-center rounded-full px-6 transition-[scale] duration-150 active:scale-[0.97] text-[15px] text-muted-foreground">{t("Show all", "Tingnan lahat")}</Link>
    </section>
  );
}
