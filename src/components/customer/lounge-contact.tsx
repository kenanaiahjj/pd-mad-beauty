"use client";

import { MapPin, Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { closureOn, hoursOn } from "@/lib/demo/rules";
import { addDays, clock, dateLabel } from "@/lib/demo/time";
import type { Lounge } from "@/lib/demo/types";
import { Panel } from "./screen";
import { useLang } from "./use-me";

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const mapHref = (l: Lounge) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name}, ${l.address}`)}`;

/** Where the lounge is and how to reach it. Hidden until the lounge has an address or a phone number. */
export function LoungeContact({ lounge, named = true, ...props }: { lounge: Lounge; named?: boolean } & React.ComponentProps<typeof Panel>) {
  const { t } = useLang();
  if (!lounge.address && !lounge.phone) return null;
  return (
    <Panel {...props}>
      <h2 className={named ? "font-medium" : "sr-only"}>{lounge.name}</h2>
      {lounge.address && <p className={named ? "text-[15px] text-muted-foreground" : undefined}>{lounge.address}</p>}
      <div className="flex flex-wrap gap-2 pt-4">
        {lounge.address && <a href={mapHref(lounge)} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "secondary", className: "h-11" })}><MapPin data-icon="inline-start" />{t("Map", "Mapa")}</a>}
        {lounge.phone && <a href={telHref(lounge.phone)} className={buttonVariants({ variant: "secondary", className: "h-11" })}><Phone data-icon="inline-start" /><span className="sr-only">{t("Call", "Tawagan")} </span>{lounge.phone}</a>}
      </div>
    </Panel>
  );
}

type T = (en: string, fil: string) => string;

/** Today's hours, and any closed days in the next two weeks. */
export function hoursText(lounge: Lounge, today: string, t: T, lang: "en" | "fil") {
  const hours = hoursOn(lounge, today);
  const soon = lounge.closures.find((c) => c.to >= today && c.from <= addDays(today, 13));
  const open = hours ? `${t("Open today", "Bukas ngayon")} ${clock(hours.opens)} ${t("to", "hanggang")} ${clock(hours.closes)}` : t("Closed today", "Sarado ngayon");
  if (!soon) return open;
  const days = soon.from === soon.to ? dateLabel(soon.from, lang) : `${dateLabel(soon.from, lang)} ${t("to", "hanggang")} ${dateLabel(soon.to, lang)}`;
  return `${open}. ${t("Closed", "Sarado")} ${days}, ${soon.reason}`;
}

/** What to say when a day has no times: closed, or just full. */
export function noTimes(lounge: Lounge, day: string, t: T) {
  if (hoursOn(lounge, day)) return t("No open times on this day. Try another.", "Walang bakanteng oras sa araw na ito. Subukan ang iba.");
  const reason = closureOn(lounge, day)?.reason;
  return `${t(`${lounge.name} is closed on this day`, `Sarado ang ${lounge.name} sa araw na ito`)}${reason ? ` (${reason})` : ""}. ${t("Try another.", "Subukan ang iba.")}`;
}
