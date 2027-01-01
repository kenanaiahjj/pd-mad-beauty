"use client";

import { Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { TextField } from "@/components/text-field";
import { TimePicker } from "@/components/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { act } from "@/lib/demo/act";
import { canCombine, canRunTogether, createBooking, earliestTime, enoughPeople, feeFor, firstOpen, firstOpenFor, getLounge, getService, hostLounge, isDrip, isShared, layout, openTimes, peso, type Pick, serviceImage, staffFor, whoDoes } from "@/lib/demo/rules";
import { addDays, clock, dateLabel, longDay, stamp, toMs, HOUR } from "@/lib/demo/time";
import type { Health, Kind, Service } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { Dock } from "../dock";
import { HealthForm } from "../health-form";
import { hoursText, noTimes, telHref } from "../lounge-contact";
import { LoungeSwitch } from "../lounge-switch";
import { type Turn, useStepIn } from "../motion";
import { Line, Panel, Screen } from "../screen";
import { LoungeMark } from "@/components/lounge-mark";
import { ServiceBanner } from "../service-banner";
import { StaffChoice } from "../staff-choice";
import { bannerOf, isOffered, menuOf } from "@/lib/demo/catalog";
import { useMe } from "../use-me";

type Step = "services" | "staff" | "health" | "time";

/** Next.js keeps a page's state after leaving it. Once a visit is booked, the next one starts at the first step, and opening another lounge from Home starts there. */
export function BookScreen() {
  const [round, setRound] = useState(0);
  const lounge = useSearchParams().get("lounge");
  const booked = useRef(false);
  useEffect(() => () => {
    if (!booked.current) return;
    booked.current = false;
    setRound((n) => n + 1);
  }, []);
  return <Booking key={`${round} ${lounge}`} onBooked={() => { booked.current = true; }} />;
}

function Booking({ onBooked }: { onBooked: () => void }) {
  const { s, now, me, lang, t } = useMe();
  const router = useRouter();
  const params = useSearchParams();
  const [again] = useState(() => {
    const b = s.bookings.find((x) => x.id === params.get("rebook") && x.customerId === me.id);
    const usable = b?.lines.every((l) => getService(s, l.serviceId).active && staffFor(s, l.serviceId).some((x) => x.id === l.staffId));
    return usable && canCombine(s, b!.lines.map((l) => l.serviceId)) ? b : undefined;
  });
  const [step, setStep] = useState<Step>(again ? (again.health || isDrip(s, again.lines.map((l) => l.serviceId)) ? "health" : "time") : "services");
  const [turn, setTurn] = useState<Turn>();
  // One menu shows at a time: the lounge opened from Home, or else the one they last booked
  const [at, setAt] = useState(() => {
    const last = s.bookings.filter((b) => b.customerId === me.id).sort((a, b) => b.day.localeCompare(a.day))[0]?.loungeId;
    return [params.get("lounge"), again?.loungeId, last].find((id) => s.services.some((x) => x.loungeId === id && isOffered(s, x))) ?? "";
  });
  const top = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  // An old search would hide the lounge just opened
  useEffect(() => () => setQuery(""), []);
  const [picked, setPicked] = useState<string[]>(again?.lines.map((l) => l.serviceId) ?? []);
  const [staff, setStaff] = useState<Record<string, string>>(Object.fromEntries(again?.lines.map((l) => [l.serviceId, l.staffId]) ?? []));
  const [wantTogether, setTogether] = useState(true);
  const [health, setHealth] = useState<Health | null>(null);
  const [day, setDay] = useState(() => (again && firstOpen(s, now, again.lines, canRunTogether(s, again.lines), me.id)?.day) || addDays(s.day, 1));
  const [start, setStart] = useState<number | null>(null);
  // The tray keeps its last words while it slides away.
  const [tray, setTray] = useState(picked);
  if (picked.length && picked !== tray) setTray(picked);
  const page = useStepIn<HTMLElement>(step, turn);

  const drip = isDrip(s, picked);
  const fee = feeFor(s, me.id, picked);
  // Anyone who could do each service. Who it is gets settled with the time
  const wants = picked.map((serviceId) => ({ serviceId, staffIds: staffFor(s, serviceId).map((x) => x.id).filter((id) => !staff[serviceId] || staff[serviceId] === "any" || id === staff[serviceId]) }));
  const possible = canRunTogether(s, picked.map((serviceId) => ({ serviceId }))) && enoughPeople(wants);
  // Lounges only join up to work side by side, at the lounge of the first service
  const shared = isShared(s, picked);
  const host = picked.length ? getLounge(s, hostLounge(s, picked)) : undefined;
  const together = (wantTogether || shared) && possible;
  const where = shared && <Line label={t("Everything at", "Lahat sa")}><span className="font-medium">{host!.name}</span></Line>;
  function timeline(choice: Pick[], at: number) {
    return layout(s, choice, at, together).map((line) => (
      <Line key={line.serviceId} label={<span className="font-medium">{getService(s, line.serviceId).name}</span>} detail={whoDoes(s, host!.id, line.staffId)}>
        <span className="text-[15px]">{clock(line.start)} – {clock(line.start + line.minutes)}</span>
      </Line>
    ));
  }
  const minutes = (side: boolean) => (picked.length ? Math.max(...layout(s, picked.map((serviceId) => ({ serviceId, staffId: "" })), 0, side).map((l) => l.start + l.minutes)) : 0);
  const max = s.settings.onlineMax;
  const pickedAt = picked.map((id) => getService(s, id).loungeId);

  function go(next: Step, way: Turn = "forward") {
    setTurn(way);
    setStep(next);
    window.scrollTo(0, 0);
  }

  /** Adds a service from the same lounge, or one that another lounge can do at the same time. Anything else starts a new visit there. */
  function toggle(id: string) {
    if (picked.includes(id)) return setPicked(picked.filter((x) => x !== id));
    const lounge = getService(s, id).loungeId;
    const room = picked.length < max;
    if (!pickedAt.includes(lounge) && !(room && canCombine(s, [...picked, id])) && picked.length) {
      const before = picked;
      toast(t(`Your visit is now at ${getLounge(s, lounge).name}`, `Sa ${getLounge(s, lounge).name} na ang visit mo`), {
        description: room ? t("Those can’t be done at the same time.", "Hindi puwedeng sabay ang mga iyon.") : t(`${max} services max online.`, `Hanggang ${max} serbisyo online.`),
        action: { label: t("Undo", "Ibalik"), onClick: () => setPicked(before) },
      });
      return setPicked([id]);
    }
    if (room && canCombine(s, [...picked, id])) setPicked([...picked, id]);
  }

  /** Opens on the first day that has room, not an empty one. */
  function chooseTime() {
    const first = earliestTime(s, now, wants, together, me.id);
    if (first) setDay(first.day);
    setStart(null);
    go("time");
  }

  const minute = Math.floor(now / 60_000);
  const soonest = useMemo(
    () => Object.fromEntries(s.services.filter((x) => x.active).map((x) => [x.id, firstOpenFor(s, minute * 60_000, x.id, me.id)])),
    [s, minute, me.id],
  );

  const people = useMemo(
    () => (step === "staff" ? Object.fromEntries(picked.map((id) => [id, staffFor(s, id).map((x) => ({ id: x.id, name: x.name, next: firstOpen(s, minute * 60_000, [{ serviceId: id, staffId: x.id }], false, me.id) }))])) : {}),
    [s, minute, step, picked, me.id],
  );

  const when = (first?: { day: string; start: number } | null) => {
    if (!first) return t("Fully booked for 2 weeks", "Puno sa loob ng 2 linggo");
    const day = first.day === s.day ? t("today", "ngayon") : first.day === addDays(s.day, 1) ? t("tomorrow", "bukas") : dateLabel(first.day, lang);
    return `${t("Next", "Susunod")}: ${day}, ${clock(first.start)}`;
  };

  if (step === "time") {
    const available = openTimes(s, now, day, wants, together, { customerId: me.id });
    const slots = [...available.keys()];
    const chosen = start !== null && slots.includes(start) ? start : null;
    const cutoff = chosen === null ? null : toMs(day, chosen) - HOUR * s.settings.freeCancelHours;
    return (
      <Screen step={step} turn={turn} back={() => go(drip ? "health" : "staff", "back")} backLabel={t("Back", "Bumalik")} title={`${longDay(day, lang)}${chosen === null ? "" : ","}`} accent={chosen === null ? undefined : clock(chosen)}>
        <div className="px-4"><TimePicker daysClassName="-mx-4 w-[calc(100%+2rem)] px-4" from={s.day} day={day} onDay={(d) => { setDay(d); setStart(null); }} slots={slots} start={chosen} onStart={setStart} lang={lang} empty={noTimes(host!, day, t)} /></div>
        <Panel className="mt-7 flex flex-col gap-3">
          {chosen !== null ? timeline(available.get(chosen)!, chosen) : picked.map((serviceId) => (
            <Line key={serviceId} label={<span className="font-medium">{getService(s, serviceId).name}</span>} detail={staff[serviceId] && staff[serviceId] !== "any" ? whoDoes(s, host!.id, staff[serviceId]) : t("Anyone", "Kahit sino")}>
              <span className="text-[15px]">{getService(s, serviceId).minutes} min</span>
            </Line>
          ))}
          {where}
          {(fee.amount > 0 || cutoff !== null) && (
            <div className="mt-2 flex flex-col gap-3 border-t pt-5">
              {fee.amount > 0 && <Line label={t("Reservation fee", "Reservation fee")} detail={t("Comes off your bill", "Ibabawas sa bill mo")}><span className="font-medium">{peso(fee.amount)}</span></Line>}
              {cutoff !== null && (
                <Line label={t("Free changes", "Libreng pagbabago")}>
                  <span className="text-[15px]">{cutoff < now ? t("Too late for this time", "Huli na para sa oras na ito") : `${t("Until", "Hanggang")} ${stamp(cutoff, lang)}`}</span>
                </Line>
              )}
            </div>
          )}
        </Panel>
        <Dock>
          <Button
            size="cta"
            disabled={chosen === null}
            onClick={() => {
              const result = act((st, at) => createBooking(st, at, { customerId: me.id, picks: available.get(chosen!)!, day, start: chosen!, together, source: "pwa", health: drip ? health : null }));
              if (!result.ok) return;
              onBooked();
              router.push(fee.amount ? `/pay?id=${result.value}` : `/booked?id=${result.value}`);
            }}
          >
            {chosen === null ? t("Choose a time", "Pumili ng oras") : fee.amount ? t("Continue", "Magpatuloy") : t("Book", "I-book")}
          </Button>
        </Dock>
      </Screen>
    );
  }

  if (step === "health") {
    return (
      <Screen step={step} turn={turn} back={() => go("staff", "back")} backLabel={t("Back", "Bumalik")} title={t("Health questions", "Mga tanong sa kalusugan")}>
        <HealthForm
          given={health}
          button={t("Choose a time", "Pumili ng oras")}
          onSend={(h) => {
            setHealth(h);
            chooseTime();
          }}
        />
      </Screen>
    );
  }

  if (step === "staff") {
    const preview = earliestTime(s, now, wants, together, me.id);
    return (
      <Screen step={step} turn={turn} back={() => go("services", "back")} backLabel={t("Back", "Bumalik")} title={t("Who would you", "Sino ang")} accent={t("like?", "gusto mo?")}>
        <div className="flex flex-col gap-2">
          {picked.map((id) => (
            <StaffChoice key={id} service={getService(s, id)} people={people[id] ?? []} value={staff[id] ?? "any"} onChange={(v) => setStaff({ ...staff, [id]: v })} anyone={soonest[id]} when={when} />
          ))}
          <Panel>
            {preview ? (
              <>
                <h2 className="title flex flex-wrap items-baseline justify-between gap-x-4 pb-4">{t("Earliest visit", "Pinakamaagang visit")}<span className="text-base tabular-nums">{dateLabel(preview.day, lang)}</span></h2>
                <div className="flex flex-col gap-3">{timeline(preview.picks, preview.start)}{where}</div>
              </>
            ) : t("Fully booked for 2 weeks. Try someone else.", "Puno sa loob ng 2 linggo. Subukan ang iba.")}
            {possible && !shared && (
              <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 border-t pt-5">
                <span>
                  <span className="block">{t("At the same time", "Sabay")}</span>
                  <span className="block text-sm text-muted-foreground tabular-nums">{t(`Saves ${minutes(false) - minutes(true)} min`, `Tipid ng ${minutes(false) - minutes(true)} min`)}</span>
                </span>
                <Switch checked={wantTogether} onCheckedChange={setTogether} />
              </label>
            )}
          </Panel>
        </div>
        <Dock>
          <Button size="cta" disabled={!preview} onClick={() => (drip ? go("health") : chooseTime())}>{t("Continue", "Magpatuloy")}</Button>
        </Dock>
      </Screen>
    );
  }

  const KINDS = s.kinds.map((k): [Kind, string, string] => [k.id, k.name, k.fil]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const searching = words.length > 0;
  const open = s.lounges.map((lounge) => ({ lounge, menu: menuOf(s, lounge.id).filter((x) => isOffered(s, x)) })).filter((g) => g.menu.length);
  const here = open.find((g) => g.lounge.id === at) ?? open[0];
  /** By name, type in either language, or lounge. */
  const found = (x: Service) => {
    const text = [x.name, x.about, x.aboutFil, ...KINDS.find(([k]) => k === x.kind)!, getLounge(s, x.loungeId).name].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  };
  // A search looks through every lounge
  const groups = searching
    ? open.map((g) => ({ ...g, menu: g.menu.filter(found) })).filter((g) => g.menu.length)
    : here ? [here] : [];
  const banner = !searching && here ? bannerOf(s, here.lounge) : undefined;
  /** Another menu starts at its top, with the lounges still in reach. */
  function visitLounge(id: string) {
    setAt(id);
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  }
  const full = picked.length >= max;
  const trayFee = feeFor(s, me.id, tray).amount;
  const trayShared = isShared(s, tray);
  const trayHost = tray.length ? getLounge(s, hostLounge(s, tray)) : undefined;
  /** From another lounge, and it can join what is chosen. */
  const joins = (x: Service) => picked.length > 0 && !full && !pickedAt.includes(x.loungeId) && canCombine(s, [...picked, x.id]);
  const partners = searching ? [] : open.filter((g) => g.lounge.id !== here?.lounge.id && g.menu.some(joins)).map((g) => g.lounge);
  const phone = trayHost?.phone;
  const callForMore = <>{t(`${max} max online. For more, call`, `Hanggang ${max} online. Tawagan ang`)} {phone ? <a href={telHref(phone)} className="font-medium text-accent-foreground">{phone}</a> : t("the lounge", "lounge")}.</>;

  return (
    <main ref={page} className={cn("min-h-dvh pt-[max(env(safe-area-inset-top),16px)]", picked.length ? "pb-72" : "pb-12")}>
      <div data-still className="flex items-center gap-2 px-4">
        <Link href="/" aria-label={t("Close", "Isara")} className={buttonVariants({ variant: "outline", size: "icon", className: "shrink-0" })}><X strokeWidth={1.6} /></Link>
        <TextField compact label={t("Search services", "Maghanap ng serbisyo")} placeholder={t("Search all lounges", "Maghanap sa lahat ng lounge")} type="search" autoComplete="off" enterKeyHint="search" value={query} onChange={setQuery} />
      </div>
      <h1 className="display px-5 pt-6 pb-4">{t("What would you like done?", "Ano ang gusto mong ipagawa?")}</h1>
      {!searching && here && <>
        <div ref={top} />
        {open.length > 1 && (
          <div data-still className="sticky top-0 z-10 bg-background px-4 pt-[max(env(safe-area-inset-top),8px)] pb-3">
            <LoungeSwitch lounges={open.map((g) => g.lounge)} value={here.lounge.id} picked={pickedAt} onChange={visitLounge} />
          </div>
        )}
        {banner && <div key={banner.id} className="pb-2"><ServiceBanner service={banner} on={picked.includes(banner.id)} disabled={full && !picked.includes(banner.id) && pickedAt.includes(banner.loungeId)} onToggle={() => toggle(banner.id)} /></div>}
      </>}
      <div className="flex flex-col gap-2">
        {groups.map(({ lounge, menu }) => (
          <Panel key={lounge.id} className="px-2 pb-2">
            <div className="flex items-center gap-3.5 px-3 pb-4">
              <LoungeMark seal lounge={lounge} />
              <div className="min-w-0">
                <h2 className="title">{lounge.name}</h2>
                <p className="text-sm text-muted-foreground tabular-nums">{hoursText(lounge, s.day, t, lang)}</p>
              </div>
            </div>
            <div className="flex flex-col gap-1">
            {menu.map((x, i) => {
              const on = picked.includes(x.id);
              const cost = feeFor(s, me.id, [x.id]).amount;
              return (
                <Fragment key={x.id}>
                {x.kind !== menu[i - 1]?.kind && <h3 className={cn("px-3 pb-1 text-[15px] font-medium text-muted-foreground", i > 0 ? "pt-5" : "pt-1")}>{KINDS.find(([k]) => k === x.kind)![lang === "fil" ? 2 : 1]}</h3>}
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={!on && pickedAt.includes(lounge.id) && (full || !canCombine(s, [...picked, x.id]))}
                  onClick={() => toggle(x.id)}
                  className="group flex w-full cursor-pointer items-center gap-4 rounded-[20px] p-3 text-left transition-[background-color,scale,opacity] duration-150 outline-none active:scale-[0.98] disabled:cursor-default disabled:opacity-45 aria-pressed:bg-accent"
                >
                  <ProductImage name={serviceImage(x)} sizes="68px" className="size-17 shrink-0 rounded-lg" />
                  <span className="min-w-0 grow">
                    <span className="block leading-snug font-medium">{x.name}</span>
                    {x.about && <span className="block pt-0.5 text-[15px] leading-snug text-pretty text-muted-foreground">{t(x.about, x.aboutFil!)}</span>}
                    <span className="block pt-1 text-[15px] tabular-nums">{t("From", "Mula")} {peso(x.price)}<span className="text-muted-foreground">, {x.minutes} min</span></span>
                    <span className="block pt-0.5 text-sm text-muted-foreground tabular-nums">{when(soonest[x.id])}</span>
                    {(x.kind === "drip" || cost > s.settings.flatFee || joins(x)) && (
                      <span className="flex flex-wrap gap-1.5 pt-2">
                        {joins(x) && <Badge variant="soft">{t("Same time", "Sabay")}</Badge>}
                        {(x.kind === "drip" || cost > s.settings.flatFee) && cost > 0 && <Badge variant="secondary" className="tabular-nums">{peso(cost)} fee</Badge>}
                        {x.kind === "drip" && <Badge variant="soft">{"Health check"}</Badge>}
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className="grid size-9 shrink-0 *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 place-items-center rounded-full bg-secondary transition-colors duration-150 group-aria-pressed:bg-primary group-aria-pressed:text-white [&_svg]:size-4.5">
                    <Plus strokeWidth={2} className={cn(on && "scale-75 opacity-0")} />
                    <Check strokeWidth={2.4} className={cn(!on && "scale-75 opacity-0")} />
                  </span>
                </button>
                </Fragment>
              );
            })}
            </div>
          </Panel>
        ))}
      </div>
      {!groups.length && (
        <Panel className="flex flex-col items-center gap-4 py-8 text-center text-muted-foreground">
          <p role="status">{searching ? t("No services match.", "Walang tumugmang serbisyo.") : t("Nothing to book online right now.", "Wala munang mabu-book online ngayon.")}</p>
          {searching && <Button variant="secondary" className="h-11" onClick={() => setQuery("")}>{t("Clear search", "Burahin ang hinanap")}</Button>}
        </Panel>
      )}
      {tray.length > 0 && (
        <Dock open={picked.length > 0}>
          <section aria-label={t("Your visit", "Ang visit mo")} className="rounded-3xl bg-card p-3 shadow-(--shadow-float) transition-[translate,opacity] duration-300 ease-drawer motion-reduce:translate-y-0! starting:translate-y-6 starting:opacity-0 in-inert:translate-y-6 in-inert:opacity-0 in-inert:duration-200">
            <div aria-live="polite" className="px-2 pt-1 pb-3">
              <p className="flex justify-between gap-4 font-medium"><span className="min-w-0">{tray.map((id) => getService(s, id).name).join(" + ")}</span><span className="shrink-0 tabular-nums">{t("From", "Mula")} {peso(tray.reduce((n, id) => n + getService(s, id).price, 0))}</span></p>
              {trayShared && <p className="text-sm text-muted-foreground">{t(`At the same time, at ${trayHost!.name}`, `Sabay, sa ${trayHost!.name}`)}</p>}
              <p className="text-sm text-muted-foreground tabular-nums">
                {trayFee > 0
                  ? t(`${peso(trayFee)} fee to book`, `${peso(trayFee)} fee para mag-book`)
                  : tray.length >= max
                    ? callForMore
                    : trayHost!.name}
              </p>
            </div>
            {partners.map((l) => <Button key={l.id} variant="secondary" className="mb-2 h-11 w-full" onClick={() => visitLounge(l.id)}><Plus data-icon="inline-start" />{t(`Add from ${l.name}`, `Magdagdag mula sa ${l.name}`)}</Button>)}
            <Button size="cta" onClick={() => go("staff")}>{t("Continue", "Magpatuloy")}</Button>
          </section>
        </Dock>
      )}
    </main>
  );
}
