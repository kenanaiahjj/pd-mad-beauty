"use client";

import { Phone } from "lucide-react";
import { useState } from "react";
import { BookingStatusBadge, FEE } from "@/components/booking-status";
import { usePanels } from "@/components/panels";
import { Qr } from "@/components/qr";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TimePicker } from "@/components/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { act } from "@/lib/demo/act";
import { cancelBooking, checkIn, getBooking, getCustomer, getLounge, getService, getStaff, isDrip, markNoShow, moveSlots, needsMoving, peso, reschedule, staffFor, startOf, type Swaps, toDeduct, undoCheckIn, undoNoShow } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, countdown, dateLabel, toMs } from "@/lib/demo/time";

/** One booking and everything the receptionist can do with it. Shown in a panel. */
export function BookingDetails({ id }: { id: string }) {
  const { state: s, now } = useDemo();
  const { show } = usePanels();
  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const b = getBooking(s, id);
  const [day, setDay] = useState(b.day > s.day ? b.day : s.day);
  const [start, setStart] = useState<number | null>(null);
  const [swaps, setSwaps] = useState<Swaps>({});
  const [copy, setCopy] = useState("Copy payment link");
  const [reason, setReason] = useState("");
  const customer = getCustomer(s, b.customerId);
  const drip = isDrip(s, b.lines.map((l) => l.serviceId));
  const slots = mode === "move" ? moveSlots(s, now, b, day, swaps) : [];
  const chosen = start !== null && slots.includes(start) ? start : null;
  const deduct = toDeduct(s, b);
  const open = ["pending_fee", "pending_review", "confirmed"].includes(b.status);

  const stuck = needsMoving(s, now).some((x) => x.id === id);
  const total = b.lines.reduce((sum, l) => sum + l.price, 0);

  return (
    <>
      <SheetHeader className="p-6 pb-0">
        <SheetTitle className="display pr-12 text-[1.625rem]">{customer.name}</SheetTitle>
        <SheetDescription>{getLounge(s, b.loungeId).name}, {dateLabel(b.day)}, {clock(startOf(b))}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-5 px-6 pb-8 text-[15px]">
        <div className="flex flex-wrap gap-2">
          <BookingStatusBadge status={b.status} />
          {stuck && <Badge variant="warn">Needs a new time or person</Badge>}
          {customer.allergy && <Badge variant="bad">Allergy: {customer.allergy}</Badge>}
          <Badge variant="secondary">{{ app: "Booked in the app", walk_in: "Walk-in", phone: "Phone", messenger: "Messenger", staff: "Booked by staff" }[b.via]}</Badge>
        </div>
        {customer.mobile && <a href={`tel:${customer.mobile.replace(/\s/g, "")}`} className={buttonVariants({ variant: "outline", className: "self-start" })}><Phone data-icon="inline-start" />{customer.mobile}</a>}
        {b.lines.map((l) => (
          <p key={l.id} className="flex justify-between gap-4"><span>{getService(s, l.serviceId).name}{l.done && " (done)"}</span><span className="text-right text-muted-foreground">{clock(l.start)}, {getStaff(s, l.staffId).name}</span></p>
        ))}
        <p className="flex justify-between gap-4 border-t pt-4"><span>Estimated total<span className="block text-sm text-muted-foreground">At the prices when it was booked</span></span><span className="tabular-nums">{peso(total)}</span></p>
        {b.fee > 0 && <p className="rounded-full bg-[var(--pink-100)] px-4 py-3 font-medium text-accent-foreground">{deduct && b.status !== "completed" ? `Paid ${peso(deduct)}, deduct from bill` : `${peso(b.feeStatus === "forfeited" ? b.forfeitedAmount ?? b.fee : b.fee)} fee: ${FEE[b.feeStatus].toLowerCase()}`}</p>}
        {b.reason && <p className="text-muted-foreground">{b.reason}</p>}
        {b.status === "pending_fee" && (
          <div className="flex items-center gap-4 rounded-[24px] bg-muted p-3 pr-5">
            <Qr value={`${location.origin}/pay?id=${b.id}`} label="Payment page QR code" className="size-28 shrink-0 rounded-[14px] bg-card p-2" />
            <div className="min-w-0 space-y-2">
              <p>Scan to pay within <span className="font-medium tabular-nums">{countdown(b.holdUntil - now)}</span>. Demo links work in this browser.</p>
              <Button size="sm" variant="outline" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(`${location.origin}/pay?id=${b.id}`);
                  setCopy("Link copied");
                } catch {
                  setCopy("Copy manually");
                }
              }}>{copy}</Button>
              {copy === "Copy manually" && <p className="wrap-anywhere select-all">{location.origin}/pay?id={b.id}</p>}
            </div>
          </div>
        )}
        {drip && !b.health && open && (
          <div className="flex items-center gap-4 rounded-[24px] bg-muted p-3 pr-5">
            <Qr value={`${location.origin}/visit?id=${b.id}`} label="Health form QR code" className="size-28 shrink-0 rounded-[14px] bg-card p-2" />
            <p>The customer scans this to fill in the health form on their own phone.</p>
          </div>
        )}
        {b.status === "pending_review" && b.health && <p className="text-muted-foreground">Waiting for the nurse or doctor. Only clinical staff can see the health answers.</p>}

        {mode === "view" && (
          <div className="flex flex-wrap gap-2">
            {b.status === "confirmed" && b.day === s.day && <Button onClick={() => act((st, at) => checkIn(st, at, id), "Checked in", (st, at) => undoCheckIn(st, id, at))}>Check in</Button>}
            {b.status === "checked_in" && <Button onClick={() => show({ kind: "points", customerId: b.customerId, bookingId: b.id })}>Complete and add points</Button>}
            {(b.status === "confirmed" || b.status === "pending_review") && <Button variant="outline" onClick={() => { setSwaps({}); setStart(null); setMode("move"); }}>Move or change staff</Button>}
            {b.status === "confirmed" && toMs(b.day, startOf(b)) <= now && <Button variant="outline" onClick={() => act((st, at) => markNoShow(st, at, id), "Marked as a no-show", deduct && s.settings.noShowOutcome !== "forfeit" ? undefined : (st, at) => undoNoShow(st, id, at))}>No-show</Button>}
            {open && <Button variant="ghost" onClick={() => setMode("cancel")}>Cancel</Button>}
            <Button variant="ghost" onClick={() => show({ kind: "customer", id: b.customerId })}>Customer card</Button>
          </div>
        )}
        {mode === "move" && (
          <>
            {b.lines.length > 1 && <p className="text-muted-foreground">All {b.lines.length} services move together.</p>}
            {b.lines.map((l) => {
              const people = staffFor(s, l.serviceId);
              const mine = getStaff(s, l.staffId);
              return <SelectField key={l.id} label={`${getService(s, l.serviceId).name} with`} value={swaps[l.id] ?? l.staffId} onChange={(staffId) => { setSwaps({ ...swaps, [l.id]: staffId }); setStart(null); }} options={[...(people.includes(mine) ? [] : [mine]), ...people].map((x) => ({ value: x.id, label: x.name }))} />;
            })}
            <TimePicker empty="No time when everyone is free. Try another day or person." from={s.day} day={day} onDay={setDay} slots={slots} start={chosen} onStart={setStart} />
            <div className="flex gap-2">
              <Button disabled={chosen === null} onClick={() => act((st, at) => reschedule(st, at, id, day, chosen!, "lounge", swaps), day === b.day && chosen === startOf(b) ? "Staff changed" : "Visit moved").ok && setMode("view")}>{chosen === startOf(b) && day === b.day ? "Change staff" : "Move visit"}</Button>
              <Button variant="ghost" onClick={() => setMode("view")}>Back</Button>
            </div>
          </>
        )}
        {mode === "cancel" && (
          <>
            <TextField label="Reason" value={reason} onChange={setReason} />
            <p className="text-muted-foreground">If the lounge cancels, a paid fee is refunded in full. If the customer asked, the {s.settings.freeCancelHours}-hour rule applies.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="destructive" onClick={() => act((st, at) => cancelBooking(st, at, id, "lounge", reason), "Visit cancelled").ok && setMode("view")}>Lounge cancels</Button>
              <Button variant="destructive" onClick={() => act((st, at) => cancelBooking(st, at, id, "customer", reason, "receptionist"), "Visit cancelled").ok && setMode("view")}>Customer cancels</Button>
              <Button variant="ghost" onClick={() => setMode("view")}>Back</Button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
