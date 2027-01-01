"use client";

import { BadgeCheck, Plus, X } from "lucide-react";
import { useState } from "react";
import { AllergyBadge } from "@/components/allergy-badge";
import { CustomerSearch } from "@/components/customer-search";
import { usePanels } from "@/components/panels";
import { Line } from "@/components/customer/screen";
import { SelectField } from "@/components/select-field";
import { TimePicker } from "@/components/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/fluid/switch";
import { Choices } from "@/components/fluid/choices";
import { useUnsaved } from "@/components/unsaved";
import { act } from "@/lib/demo/act";
import { bookingName, canRunTogether, clashes, closureOn, createBooking, enoughPeople, feeFor, getCustomer, getLounge, getService, getStaff, hostLounge, hoursOn, isDrip, isShared, layout, openTimes, peso, type Pick, staffFor, startOf, waivesFee } from "@/lib/demo/rules";
import { deskLounge } from "@/lib/desk-lounge";
import { useDemo } from "@/lib/demo/store";
import { clock } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";

/** Offers "Anyone" when there is a choice of people. */
const anyone = (people: { value: string; label: string }[]) => (people.length > 1 ? [{ value: "any", label: "Anyone" }, ...people] : people);

export type Slot = { staffId: string; day: string; start: number };

/** One form, no steps, so a receptionist can book in under a minute. */
export function NewBooking({ source, loungeId: fixed, customerId: given = "", slot, onDone }: { source: "receptionist" | "staff"; loungeId?: string; customerId?: string; /** The empty time tapped on the calendar. */ slot?: Slot; onDone: (id: string) => void }) {
  const { state: s, now } = useDemo();
  const { show } = usePanels();
  const [began] = useState(() => Date.now());
  const [customerId, setCustomer] = useState(given);
  const [requestFee, setRequestFee] = useState(false);
  const [via, setVia] = useState<Booking["via"]>(source === "staff" ? "staff" : "walk_in");
  const [loungeId, setLounge] = useState(fixed ?? s.staff.find((x) => x.id === slot?.staffId)?.loungeId ?? (deskLounge(s.lounges.map((l) => l.id)) || s.lounges[0].id));
  // "any" leaves it to whoever is free at the chosen time
  const [lines, setLines] = useState<Pick[]>([{ serviceId: "", staffId: "" }]);
  const [wantTogether, setTogether] = useState(true);
  const [day, setDay] = useState(slot && slot.day > s.day ? slot.day : s.day);
  const [start, setStart] = useState<number | null>(slot?.start ?? null);

  const nobody = lines.find((l) => l.serviceId && !l.staffId);
  const picks = lines.filter((l) => l.serviceId && l.staffId);
  const wants = picks.map(({ serviceId, staffId }) => ({ serviceId, staffIds: staffId === "any" ? staffFor(s, serviceId).map((x) => x.id) : [staffId] }));
  const possible = canRunTogether(s, picks.map(({ serviceId, staffId }) => ({ serviceId, staffId: staffId === "any" ? undefined : staffId }))) && enoughPeople(wants);
  const together = wantTogether && possible;
  const times = openTimes(s, now, day, wants, together, { walkIn: true });
  const slots = [...times.keys()];
  const chosen = start !== null && slots.includes(start) ? start : null;
  useUnsaved(customerId !== given || lines.some((l) => l.serviceId));
  const customer = s.customers.find((c) => c.id === customerId);
  const ids = picks.map((p) => p.serviceId);
  const fee = customer && ids.length ? feeFor(s, customerId, ids) : null;
  const canWaive = waivesFee(s, via, ids);
  const total = ids.reduce((sum, id) => sum + getService(s, id).price, 0);
  const due = canWaive && !requestFee ? 0 : fee?.amount ?? 0;
  const minutes = picks.length ? Math.max(...layout(s, picks, 0, together).map((l) => l.start + l.minutes)) : 0;
  const host = ids.length ? hostLounge(s, ids) : loungeId;
  const other = customer && chosen !== null && clashes(s, now, customerId, day, layout(s, picks, chosen, together));
  const shut = closureOn(getLounge(s, host), day);
  // The first service sets the lounge. At the counter, more can come from the other two.
  const menu = (i: number) => [...s.services]
    .filter((x) => x.active && (x.loungeId === loungeId || (i > 0 && !fixed)))
    .sort((a, b) => Number(b.loungeId === loungeId) - Number(a.loungeId === loungeId))
    .map((x) => ({ value: x.id, label: `${x.name}, ${x.minutes} min${x.loungeId === loungeId ? "" : `, ${getLounge(s, x.loungeId).short}`}` }));

  const change = (i: number, line: Pick) => setLines(lines.map((l, j) => (i === j ? line : l)));
  const chooseLounge = (id: string) => { setLounge(id); setLines([{ serviceId: "", staffId: "" }]); };
  function choose(i: number, serviceId: string) {
    const used = lines.filter((_, j) => j !== i).map((l) => l.staffId);
    const people = serviceId ? staffFor(s, serviceId) : [];
    change(i, { serviceId, staffId: (people.find((x) => x.id === (slot?.staffId || (source === "staff" && s.staffId)) && !used.includes(x.id)) ?? (people.length > 1 ? { id: "any" } : people[0]))?.id ?? "" });
  }

  return (
    <div className="grid gap-3">
      <div className="flex min-w-0 flex-col gap-3">
        <Card>
          <CardContent className="flex flex-col gap-4">
            {customer ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 grow">
                  <p className="text-lg font-medium">{customer.name}{customer.verified && <BadgeCheck role="img" aria-label="Verified" className="ml-1.5 inline size-4.5 -translate-y-px text-ok-foreground" strokeWidth={1.6} />}</p>
                  <p className="truncate text-muted-foreground">{customer.email}</p>
                </div>
                {!customer.verified && <Badge variant="warn">Email not verified</Badge>}
                {customer.allergy && <AllergyBadge allergy={customer.allergy} />}
                <Button variant="ghost" onClick={() => setCustomer("")}>Change</Button>
              </div>
            ) : (
              <CustomerSearch onPick={setCustomer}>
                {source === "receptionist" && <Button variant="secondary" className="self-start" onClick={() => show({ kind: "register", onDone: setCustomer })}><Plus data-icon="inline-start" />New customer</Button>}
              </CustomerSearch>
            )}
            {source === "receptionist" && (
              <Choices label="How they booked" value={via} onChange={(v) => setVia(v as Booking["via"])} options={[{ value: "walk_in", label: "Walk-in" }, { value: "phone", label: "Phone" }, { value: "messenger", label: "Messenger" }]} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Services</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-4">
            {!fixed && (
              s.lounges.length > 4
                ? <SelectField label="Lounge" value={loungeId} onChange={chooseLounge} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} />
                : <Choices label="Lounge" value={loungeId} onChange={chooseLounge} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} />
            )}
            {lines.map((line, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2">
                <SelectField className="min-w-36 flex-1" label={`Service ${i + 1}`} value={line.serviceId} onChange={(v) => choose(i, v)} options={[{ value: "", label: "Choose" }, ...menu(i)]} />
                <SelectField className="min-w-36 flex-1" label="Staff" value={line.staffId} onChange={(staffId) => change(i, { ...line, staffId })} options={line.serviceId ? anyone(staffFor(s, line.serviceId).map((x) => ({ value: x.id, label: x.name }))) : [{ value: "", label: "Service first" }]} />
                {line === nobody && <p role="status" className="basis-full px-1 text-sm text-bad-foreground">Nobody does this service right now.</p>}
                {lines.length > 1 && <Button variant="ghost" size="icon" aria-label={`Remove service ${i + 1}`} onClick={() => setLines(lines.filter((_, j) => j !== i))}><X /></Button>}
              </div>
            ))}
            <Button variant="outline" className="self-start" onClick={() => setLines([...lines, { serviceId: "", staffId: "" }])}><Plus data-icon="inline-start" />Add a service</Button>
            {picks.length > 1 && (
              <Switch
                className="flex-row-reverse justify-between border-t px-0 pt-5 pb-0"
                disabled={!possible}
                checked={together}
                onToggle={() => setTogether(!together)}
                label={<>
                  <span className="block font-medium">At the same time</span>
                  <span className="block text-sm text-muted-foreground">{possible ? `${minutes} min in all` : "Needs different staff and an allowed pair"}</span>
                </>}
              />
            )}
          </CardContent>
        </Card>
      </div>
      {picks.length > 0 && <Card>
        <CardHeader><CardTitle>Time</CardTitle></CardHeader>
        <CardContent>
            <TimePicker from={s.day} day={day} onDay={setDay} slots={slots} start={chosen} onStart={setStart} empty={hoursOn(getLounge(s, host), day) ? "No time when everyone is free. Try another day or person." : `Closed on this day${shut ? ` (${shut.reason})` : ""}. Try another.`} />
        </CardContent>
      </Card>}
      <Card>
        <CardContent className="flex flex-col gap-5">
          {picks.length > 0 && (
            <div className="flex flex-col gap-3">
              {(picks.length > 1 || picks.some((p) => p.staffId === "any")) && picks.map((line, i) => {
                const service = getService(s, line.serviceId);
                const who = (chosen !== null && times.get(chosen)?.[i].staffId) || line.staffId;
                return <Line key={i} label={service.name} detail={who === "any" ? "Anyone free" : getStaff(s, who).name}>{peso(service.price)}</Line>;
              })}
              <Line className={picks.length > 1 || picks.some((p) => p.staffId === "any") ? "border-t pt-4 text-lg font-medium" : "text-lg font-medium"} label="Total" detail={`${minutes} min`}>{peso(total)}</Line>
              {isShared(s, ids) && <Line label="Everything happens at">{getLounge(s, host).name}</Line>}
              {fee && canWaive && fee.amount > 0 && (
                <Switch className="flex-row-reverse justify-between px-0" checked={requestFee} onToggle={() => setRequestFee(!requestFee)} label="Ask for the fee" />
              )}
              {fee && due > 0 && <>
                <Line label="Fee now" detail={`${fee.why} Paid on their phone within ${s.settings.holdMinutes} min.`}>{peso(due)}</Line>
                <Line label="At checkout">{peso(Math.max(0, total - due))}</Line>
              </>}
              {isDrip(s, ids) && <Line label="Health form">On their phone, then reviewed</Line>}
            </div>
          )}
          {other && <p role="status" className="rounded-2xl bg-warn p-4 text-warn-foreground">{customer.name} already has a visit then: {bookingName(s, other)}, {clock(startOf(other))}.</p>}
          <Button
            size="cta"
            disabled={!customer || chosen === null || picks.length !== lines.length}
            onClick={() => {
              const result = act((st, at) => createBooking(st, at, { customerId, picks: times.get(chosen!)!, day, start: chosen!, together, source, via, requestFee, seconds: Math.round((at - began) / 1000) }), `Booked ${customer ? getCustomer(s, customerId).name : ""}`);
              if (result.ok) onDone(result.value);
            }}
          >
            {!customer ? "Choose a customer" : picks.length !== lines.length ? "Choose a service" : chosen === null ? "Choose a time" : `Book ${clock(chosen)}`}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
