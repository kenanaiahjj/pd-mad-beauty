"use client";

import { Phone } from "lucide-react";
import { useState } from "react";
import { AllergyBadge } from "@/components/allergy-badge";
import { BookingStatusBadge, FEE } from "@/components/booking-status";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { usePanels } from "@/components/panels";
import { Line } from "@/components/customer/screen";
import { Qr } from "@/components/qr";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TimePicker } from "@/components/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { VisitServices } from "@/components/visit-services";
import { act } from "@/lib/demo/act";
import { cancelBooking, checkIn, getBooking, getCustomer, getLounge, getService, getStaff, isDrip, isFreeToChange, markNoShow, moveSlots, needsMoving, paidLeft, peso, readyToPay, reschedule, reviewMissed, staffFor, startOf, type Swaps, toDeduct, undoCheckIn, undoNoShow, whoDoes } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, countdown, dateLabel, toMs } from "@/lib/demo/time";

/** One booking and everything the receptionist can do with it. Shown in a panel. With `own`, a staff member changes their own visit: contact details, payment and fees stay with reception. */
export function BookingDetails({ id, own = false }: { id: string; own?: boolean }) {
  const { state: s, now } = useDemo();
  const { show } = usePanels();
  const [mode, setMode] = useState<"view" | "move" | "services" | "cancel">("view");
  const b = getBooking(s, id);
  const [day, setDay] = useState(b.day > s.day ? b.day : s.day);
  const [start, setStart] = useState<number | null>(null);
  const [swaps, setSwaps] = useState<Swaps>({});
  const [copy, setCopy] = useState("Copy payment link");
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState(false);
  const customer = getCustomer(s, b.customerId);
  const drip = isDrip(s, b.lines.map((l) => l.serviceId));
  const slots = mode === "move" ? moveSlots(s, now, b, day, swaps) : [];
  const chosen = start !== null && slots.includes(start) ? start : null;
  const deduct = toDeduct(s, b);
  const open = ["pending_fee", "pending_review", "confirmed"].includes(b.status);

  const stuck = reviewMissed(b, now) || needsMoving(s, now).some((x) => x.id === id);
  const held = ["paid", "partly_refunded"].includes(b.feeStatus) ? paidLeft(s, id) : 0;
  const early = isFreeToChange(s, now, b);
  const total = b.lines.reduce((sum, l) => sum + l.price, 0);

  // Giving the fee back can't be undone, so that asks first
  const returned = held > 0 && s.settings.noShowOutcome !== "forfeit";
  const noShow = () => act((st, at) => markNoShow(st, at, id), "Marked as a no-show", returned ? undefined : (st, at) => undoNoShow(st, id, at));

  return (
    <>
      <ConfirmDialog open={missing} onOpenChange={setMissing} title="Mark as a no-show?" note={`${peso(held)} ${s.settings.noShowOutcome === "credit" ? "goes to store credit" : "is refunded"}. This can’t be undone.`} action="Mark as a no-show" onConfirm={noShow} />
      <SheetHeader className="p-6 pb-0">
        <SheetTitle className="display pr-12 text-[1.625rem]">{customer.name}</SheetTitle>
        <SheetDescription>{getLounge(s, b.loungeId).name}, {dateLabel(b.day)}, {clock(startOf(b))}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-5 px-6 pb-8 text-[15px]">
        <div className="flex flex-wrap gap-2">
          <BookingStatusBadge status={b.status} label={readyToPay(b) ? "Ready to pay" : undefined} />
          {stuck && <Badge variant="warn">Needs a new time or person</Badge>}
          {customer.allergy && <AllergyBadge allergy={customer.allergy} />}
          <Badge variant="secondary">{{ app: "Booked in the app", walk_in: "Walk-in", phone: "Phone", messenger: "Messenger", staff: "Booked by staff" }[b.via]}</Badge>
        </div>
        {!own && customer.mobile && <a href={`tel:${customer.mobile.replace(/\s/g, "")}`} className={buttonVariants({ variant: "outline", className: "self-start" })}><Phone data-icon="inline-start" />{customer.mobile}</a>}
        {mode === "services" ? <VisitServices id={id} onDone={() => setMode("view")} /> : b.lines.map((l) => (
          <Line key={l.id} label={getService(s, l.serviceId).name} detail={`${clock(l.start)}, ${whoDoes(s, b.loungeId, l.staffId)}${l.done && b.status === "checked_in" ? ", finished" : ""}`}>{b.lines.length > 1 && peso(l.price)}</Line>
        ))}
        <div className="flex flex-col gap-3 border-t pt-4">
          <Line label="Estimate" detail="At the booked prices">{peso(total)}</Line>
          {b.fee > 0 && (deduct && b.status !== "completed"
            ? <Line className="font-medium" label="Deduct from bill" detail="Fee already paid">−{peso(deduct)}</Line>
            : <Line label="Reservation fee" detail={FEE[b.feeStatus]}>{peso(b.feeStatus === "forfeited" ? b.forfeitedAmount ?? b.fee : b.fee)}</Line>)}
        </div>
        {b.reason && <p className="text-muted-foreground">{b.reason}</p>}
        {b.status === "pending_fee" && (
          <div className="flex items-center gap-4 rounded-2xl bg-muted p-3 pr-5">
            <Qr value={`${location.origin}/pay?id=${b.id}`} label="Payment page QR code" className="size-28 shrink-0 rounded-lg bg-card p-2" />
            <div className="min-w-0 space-y-2">
              <p>Scan to pay within <span className="font-medium tabular-nums">{countdown(b.holdUntil - now)}</span>. Works in this browser only.</p>
              <Button variant="outline" onClick={async () => {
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
          <div className="flex items-center gap-4 rounded-2xl bg-muted p-3 pr-5">
            <Qr value={`${location.origin}/visit?id=${b.id}`} label="Health form QR code" className="size-28 shrink-0 rounded-lg bg-card p-2" />
            <p><span className="block font-medium">Health form</span><span className="text-muted-foreground">Scan to fill in</span></p>
          </div>
        )}
        {b.status === "pending_review" && b.health && <p className="text-muted-foreground">With the nurse or doctor</p>}

        {mode === "view" && (
          <div className="flex flex-wrap gap-2">
            {b.status === "confirmed" && b.day <= s.day && <Button onClick={() => act((st, at) => checkIn(st, at, id), "Checked in", (st, at) => undoCheckIn(st, id, at))}>{b.day < s.day ? "They came" : "Check in"}</Button>}
            {!own && b.status === "checked_in" && <Button onClick={() => show({ kind: "points", customerId: b.customerId, bookingId: b.id })}>Complete visit</Button>}
            {(b.status === "confirmed" || b.status === "pending_review") && <Button variant="outline" onClick={() => { setSwaps({}); setStart(null); setMode("move"); }}>Change time or staff</Button>}
            {["confirmed", "pending_review", "checked_in"].includes(b.status) && b.day >= s.day && (!drip || b.lines.length > 1) && <Button variant="outline" onClick={() => setMode("services")}>Change services</Button>}
            {["completed", "cancelled", "no_show"].includes(b.status) && <Button variant="outline" onClick={() => show({ kind: "booking", customerId: b.customerId, own: own || undefined })}>Book again</Button>}
            {!own && b.status === "confirmed" && toMs(b.day, startOf(b)) <= now && <Button variant="outline" onClick={() => (returned ? setMissing(true) : noShow())}>No-show</Button>}
            {open && (!own || !held) && <Button variant="ghost" onClick={() => setMode("cancel")}>Cancel</Button>}
            {!own && <Button variant="ghost" onClick={() => show({ kind: "customer", id: b.customerId })}>Customer card</Button>}
          </div>
        )}
        {own && open && held > 0 && mode === "view" && <p className="text-sm text-muted-foreground">A fee was paid, so reception handles cancelling.</p>}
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
            <div className="flex flex-col gap-3">
              <Line label="Lounge cancels">{held ? `${peso(held)} refunded` : "No fee to return"}</Line>
              <Line label="Customer cancels" detail={held ? `${early ? "More" : "Less"} than ${s.settings.freeCancelHours} hours before` : undefined}>{held ? `${peso(held)} ${{ credit: "to store credit", refund: "refunded", forfeit: "kept" }[early ? s.settings.earlyOutcome : s.settings.lateOutcome]}` : "No fee to return"}</Line>
            </div>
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
