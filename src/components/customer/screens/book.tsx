"use client";

import { Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { TimePicker } from "@/components/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { act } from "@/lib/demo/act";
import { canRunTogether, createBooking, feeFor, firstOpen, firstOpenFor, getLounge, getService, getStaff, isDrip, isShared, layout, openSlots, peso, serviceImage, staffFor } from "@/lib/demo/rules";
import { addDays, clock, dateLabel, longDay, stamp, toMs, HOUR } from "@/lib/demo/time";
import type { Health, Kind } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { Dock } from "../dock";
import { HealthForm } from "../health-form";
import { hoursText, noTimes, telHref } from "../lounge-contact";
import { type Turn, useStepIn } from "../motion";
import { Line, Panel, Screen } from "../screen";
import { useMe } from "../use-me";

const KINDS: [Kind, string, string][] = [["lashes", "Lashes", "Pilikmata"], ["nails", "Nails", "Kuko"], ["brows", "Brows", "Kilay"], ["drip", "Drips", "Drip"]];

type Step = "services" | "staff" | "health" | "time";

/** Next.js keeps a page's state after leaving it. Once a visit is booked, the next one starts at the first step. */
export function BookScreen() {
  const [round, setRound] = useState(0);
  const booked = useRef(false);
  useEffect(() => () => {
    if (!booked.current) return;
    booked.current = false;
    setRound((n) => n + 1);
  }, []);
  return <Booking key={round} onBooked={() => { booked.current = true; }} />;
}

function Booking({ onBooked }: { onBooked: () => void }) {
  const { s, now, me, lang, t } = useMe();
  const router = useRouter();
  const query = useSearchParams();
  const [again] = useState(() => {
    const b = s.bookings.find((x) => x.id === query.get("rebook") && x.customerId === me.id);
    const usable = b?.lines.every((l) => getService(s, l.serviceId).active && staffFor(s, l.serviceId).some((x) => x.id === l.staffId));
    return usable && !isShared(s, b!.lines.map((l) => l.serviceId)) ? b : undefined;
  });
  const [step, setStep] = useState<Step>(again ? (again.health || isDrip(s, again.lines.map((l) => l.serviceId)) ? "health" : "time") : "services");
  const [turn, setTurn] = useState<Turn>();
  // Set when someone opens one lounge from Home. Empty shows every lounge.
  const [only, setOnly] = useState(s.lounges.find((l) => l.id === query.get("lounge"))?.id ?? "");
  const [kind, setKind] = useState<Kind | "all">("all");
  const [picked, setPicked] = useState<string[]>(again?.lines.map((l) => l.serviceId) ?? []);
  const [staff, setStaff] = useState<Record<string, string>>(Object.fromEntries(again?.lines.map((l) => [l.serviceId, l.staffId]) ?? []));
  const [wantTogether, setTogether] = useState(true);
  const [health, setHealth] = useState<Health | null>(null);
  const [day, setDay] = useState(() => (again && firstOpen(s, now, again.lines, canRunTogether(s, again.lines))?.day) || addDays(s.day, 1));
  const [start, setStart] = useState<number | null>(null);
  // The tray keeps its last words while it slides away.
  const [tray, setTray] = useState(picked);
  if (picked.length && picked !== tray) setTray(picked);
  const page = useStepIn<HTMLElement>(step, turn);

  const drip = isDrip(s, picked);
  const fee = feeFor(s, me.id, picked);
  // Keep every valid assignment until the customer chooses a time.
  type Assignment = { serviceId: string; staffId: string }[];
  const options = picked.reduce<Assignment[]>((choices, serviceId) => {
    const eligible = staffFor(s, serviceId).filter((x) => !staff[serviceId] || staff[serviceId] === "any" || x.id === staff[serviceId]);
    return choices.flatMap((choice) => eligible.map(({ id }) => [...choice, { serviceId, staffId: id }]));
  }, [[]]);
  const parallel = options.filter((choice) => canRunTogether(s, choice));
  const possible = parallel.length > 0;
  const together = wantTogether && possible;
  const assignments = together ? parallel : options;
  const picks = assignments[0] ?? [];
  function earliest() {
    return assignments.flatMap((choice) => {
      const first = firstOpen(s, now, choice, together);
      return first ? [{ ...first, choice }] : [];
    }).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)[0];
  }
  function timeline(choice: Assignment, at: number) {
    return layout(s, choice, at, together).map((line) => (
      <Line key={line.serviceId} label={<span className="font-medium">{getService(s, line.serviceId).name}</span>} detail={getStaff(s, line.staffId).name}>
        <span className="text-[15px]">{clock(line.start)} – {clock(line.start + line.minutes)}</span>
      </Line>
    ));
  }
  const minutes = (side: boolean) => (picks.length ? Math.max(...layout(s, picks, 0, side).map((l) => l.start + l.minutes)) : 0);
  const max = s.settings.onlineMax;

  function go(next: Step, way: Turn = "forward") {
    setTurn(way);
    setStep(next);
    window.scrollTo(0, 0);
  }

  /** One visit is at one lounge, so picking from another lounge starts over there. */
  function toggle(id: string) {
    if (picked.includes(id)) return setPicked(picked.filter((x) => x !== id));
    const lounge = getService(s, id).loungeId;
    if (picked.length && getService(s, picked[0]).loungeId !== lounge) {
      const before = picked;
      toast(t(`Your visit is now at ${getLounge(s, lounge).name}`, `Sa ${getLounge(s, lounge).name} na ang visit mo`), {
        description: t("One booking is for one lounge.", "Isang lounge lang sa bawat booking."),
        action: { label: t("Undo", "Ibalik"), onClick: () => setPicked(before) },
      });
      return setPicked([id]);
    }
    if (picked.length < max) setPicked([...picked, id]);
  }

  /** Opens on the first day that has room, not an empty one. */
  function chooseTime() {
    const first = earliest();
    if (first) setDay(first.day);
    setStart(null);
    go("time");
  }

  const minute = Math.floor(now / 60_000);
  const soonest = useMemo(
    () => Object.fromEntries(s.services.filter((x) => x.active).map((x) => [x.id, firstOpenFor(s, minute * 60_000, x.id)])),
    [s, minute],
  );

  const when = (first?: { day: string; start: number } | null) => {
    if (!first) return t("Fully booked for 2 weeks", "Puno sa loob ng 2 linggo");
    const day = first.day === s.day ? t("today", "ngayon") : first.day === addDays(s.day, 1) ? t("tomorrow", "bukas") : dateLabel(first.day, lang);
    return `${t("Next", "Susunod")}: ${day}, ${clock(first.start)}`;
  };

  if (step === "time") {
    const available = new Map<number, Assignment>();
    for (const assignment of assignments) {
      for (const at of openSlots(s, now, day, assignment, together)) {
        if (!available.has(at)) available.set(at, assignment);
      }
    }
    const slots = Array.from(available.keys()).sort((a, b) => a - b);
    const chosen = start !== null && slots.includes(start) ? start : null;
    const cutoff = chosen === null ? null : toMs(day, chosen) - HOUR * s.settings.freeCancelHours;
    return (
      <Screen step={step} turn={turn} back={() => go(drip ? "health" : "staff", "back")} backLabel={t("Back", "Bumalik")} title={`${longDay(day, lang)}${chosen === null ? "" : ","}`} accent={chosen === null ? undefined : clock(chosen)}>
        <div className="px-4"><TimePicker daysClassName="-mx-4 w-[calc(100%+2rem)] px-4" from={s.day} day={day} onDay={(d) => { setDay(d); setStart(null); }} slots={slots} start={chosen} onStart={setStart} lang={lang} empty={noTimes(getLounge(s, getService(s, picked[0]).loungeId), day, t)} /></div>
        <Panel className="mt-7 flex flex-col gap-3">
          {chosen !== null ? timeline(available.get(chosen)!, chosen) : picked.map((serviceId) => (
            <Line key={serviceId} label={<span className="font-medium">{getService(s, serviceId).name}</span>} detail={staff[serviceId] && staff[serviceId] !== "any" ? getStaff(s, staff[serviceId]).name : t("Anyone", "Kahit sino")}>
              <span className="text-[15px]">{getService(s, serviceId).minutes} min</span>
            </Line>
          ))}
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
    const preview = earliest();
    return (
      <Screen step={step} turn={turn} back={() => go("services", "back")} backLabel={t("Back", "Bumalik")} title={t("Who would you", "Sino ang")} accent={t("like?", "gusto mo?")}>
        <div className="flex flex-col gap-2">
          {picked.map((id) => (
            <section key={id} className="mx-4 rounded-3xl bg-card px-5 pt-6 pb-4">
              <h2 className="title flex items-center gap-4 pb-3"><ProductImage name={serviceImage(getService(s, id))} sizes="56px" className="size-14 shrink-0 rounded-lg" />{getService(s, id).name}</h2>
              <ToggleGroup aria-label={getService(s, id).name} variant="slot" value={[staff[id] ?? "any"]} onValueChange={(v) => v[0] && setStaff({ ...staff, [id]: v[0] })} spacing={1} className="-mx-3 grid w-[calc(100%+1.5rem)] grid-cols-1 rounded-none">
                {[{ id: "any", name: t("Anyone", "Kahit sino") }, ...staffFor(s, id)].map((x) => (
                  <ToggleGroupItem key={x.id} value={x.id} className="h-auto justify-between gap-4 rounded-xl bg-transparent px-3 py-2.5 text-left text-base whitespace-normal aria-pressed:border-transparent aria-pressed:text-foreground">
                    <span className="min-w-0">
                      <span className="block font-medium">{x.name}</span>
                      <span className="block text-sm font-normal text-muted-foreground tabular-nums">{when(x.id === "any" ? soonest[id] : firstOpen(s, now, [{ serviceId: id, staffId: x.id }]))}</span>
                    </span>
                    <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-muted-foreground/40 text-transparent transition-colors duration-150 group-aria-pressed/toggle:border-primary group-aria-pressed/toggle:bg-primary group-aria-pressed/toggle:text-white">
                      <Check strokeWidth={2.4} className="size-3.5" />
                    </span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </section>
          ))}
          <Panel>
            {preview ? (
              <>
                <h2 className="title flex flex-wrap items-baseline justify-between gap-x-4 pb-4">{t("Earliest visit", "Pinakamaagang visit")}<span className="text-base tabular-nums">{dateLabel(preview.day, lang)}</span></h2>
                <div className="flex flex-col gap-3">{timeline(preview.choice, preview.start)}</div>
              </>
            ) : t("Fully booked for 2 weeks. Try someone else.", "Puno sa loob ng 2 linggo. Subukan ang iba.")}
            {possible && (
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

  const inView = s.services.filter((x) => x.active && (!only || x.loungeId === only));
  const kinds = KINDS.filter(([k]) => inView.some((x) => x.kind === k));
  const shown = kinds.some(([k]) => k === kind) ? kind : "all";
  const groups = s.lounges.map((lounge) => ({ lounge, menu: inView.filter((x) => x.loungeId === lounge.id && (shown === "all" || x.kind === shown)) })).filter((g) => g.menu.length);
  const pickedAt = picked.length ? getService(s, picked[0]).loungeId : "";
  const full = picked.length >= max;
  const trayFee = feeFor(s, me.id, tray).amount;
  const phone = pickedAt && getLounge(s, pickedAt).phone;
  const callForMore = <>{t(`${max} max online. For more, call`, `Hanggang ${max} online. Tawagan ang`)} {phone ? <a href={telHref(phone)} className="font-medium text-accent-foreground">{phone}</a> : t("the lounge", "lounge")}.</>;

  return (
    <main ref={page} className={cn("min-h-dvh pt-[max(env(safe-area-inset-top),16px)]", picked.length ? "pb-72" : "pb-12")}>
      <div data-still className="px-4">
        <Link href="/" aria-label={t("Close", "Isara")} className={buttonVariants({ variant: "outline", size: "icon" })}><X strokeWidth={1.6} /></Link>
      </div>
      <h1 className="display px-5 pt-6 pb-3">
        {only ? t("What would you like at", "Ano ang gusto mo sa") : t("What would you", "Ano ang gusto")}{" "}
        {only ? `${getLounge(s, only).name}?` : t("like done?", "mong ipagawa?")}
      </h1>
      {kinds.length > 1 && (
        <ToggleGroup
          aria-label={t("Type of service", "Uri ng serbisyo")}
          spacing={1}
          value={[shown]}
          onValueChange={(v) => v[0] && setKind(v[0] as Kind | "all")}
          className="flex w-full overflow-x-auto rounded-none px-4 pt-2 pb-4 [scrollbar-width:none]"
        >
          <ToggleGroupItem value="all">{t("All", "Lahat")}</ToggleGroupItem>
          {kinds.map(([k, en, fil]) => <ToggleGroupItem key={k} value={k}>{t(en, fil)}</ToggleGroupItem>)}
        </ToggleGroup>
      )}
      <div className="flex flex-col gap-2">
        {groups.map(({ lounge, menu }) => (
          <Panel key={lounge.id} className="px-3 pb-3">
            <h2 className="title px-2">{only ? t("Services", "Mga serbisyo") : lounge.name}</h2>
            <p className="px-2 pb-2 text-sm text-muted-foreground tabular-nums">{hoursText(lounge, s.day, t, lang)}</p>
            <div className="flex flex-col gap-1">
            {menu.map((x, i) => {
              const on = picked.includes(x.id);
              const cost = feeFor(s, me.id, [x.id]).amount;
              return (
                <Fragment key={x.id}>
                {shown === "all" && x.kind !== menu[i - 1]?.kind && <h3 className={cn("px-2 pb-1 text-[15px] font-medium text-muted-foreground", i > 0 ? "pt-4" : "pt-2")}>{KINDS.find(([k]) => k === x.kind)![lang === "fil" ? 2 : 1]}</h3>}
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={full && !on && pickedAt === lounge.id}
                  onClick={() => toggle(x.id)}
                  className="group flex w-full cursor-pointer items-center gap-3.5 rounded-2xl p-2 text-left transition-[background-color,scale,opacity] duration-150 outline-none active:scale-[0.98] disabled:cursor-default disabled:opacity-45 aria-pressed:bg-accent"
                >
                  <ProductImage name={serviceImage(x)} sizes="68px" className="size-17 shrink-0 rounded-lg" />
                  <span className="min-w-0 grow">
                    <span className="block leading-snug font-medium">{x.name}</span>
                    <span className="block text-[15px] tabular-nums">{t("From", "Mula")} {peso(x.price)}<span className="text-muted-foreground">, {x.minutes} min</span></span>
                    <span className="block text-sm text-muted-foreground tabular-nums">{when(soonest[x.id])}</span>
                    {(x.kind === "drip" || cost > s.settings.flatFee) && (
                      <span className="flex flex-wrap gap-1.5 pt-1.5">
                        {cost > 0 && <Badge variant="secondary" className="tabular-nums">{peso(cost)} fee</Badge>}
                        {x.kind === "drip" && <Badge variant="soft">{t("Clinical review", "Pagsusuring klinikal")}</Badge>}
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
      {!groups.length && <Panel className="py-8 text-center text-muted-foreground">{t("Nothing to book online right now.", "Wala munang mabu-book online ngayon.")}</Panel>}
      {only && <Button variant="ghost" className="mx-auto mt-3 flex h-11" onClick={() => setOnly("")}>{t("All lounges", "Lahat ng lounge")}</Button>}
      {tray.length > 0 && (
        <Dock open={picked.length > 0}>
          <section aria-label={t("Your visit", "Ang visit mo")} className="rounded-3xl bg-card p-3 shadow-(--shadow-float) transition-[translate,opacity] duration-300 ease-drawer motion-reduce:translate-y-0! starting:translate-y-6 starting:opacity-0 in-inert:translate-y-6 in-inert:opacity-0 in-inert:duration-200">
            <div aria-live="polite" className="px-2 pt-1 pb-3">
              <p className="flex justify-between gap-4 font-medium"><span className="min-w-0">{tray.map((id) => getService(s, id).name).join(" + ")}</span><span className="shrink-0 tabular-nums">{t("From", "Mula")} {peso(tray.reduce((n, id) => n + getService(s, id).price, 0))}</span></p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {trayFee > 0
                  ? t(`${peso(trayFee)} fee to book`, `${peso(trayFee)} fee para mag-book`)
                  : tray.length >= max
                    ? callForMore
                    : getLounge(s, getService(s, tray[0]).loungeId).name}
              </p>
            </div>
            <Button size="cta" onClick={() => go("staff")}>{t("Continue", "Magpatuloy")}</Button>
          </section>
        </Dock>
      )}
    </main>
  );
}
