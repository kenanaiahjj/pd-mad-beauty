"use client";

import { useState } from "react";
import { clock, dateLabel, toMs } from "@/lib/demo/time";
import { usePanels } from "@/components/panels";
import { CustomerSearch, type Found } from "@/components/customer-search";
import { Line } from "@/components/customer/screen";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { useUnsaved } from "@/components/unsaved";
import { act } from "@/lib/demo/act";
import { balance, bookingName, creditPoints, getCustomer, getLounge, peso, pointsFor, receiptUsed, requestDiscount, startOf, toDeduct, worth } from "@/lib/demo/rules";
import { deskLounge } from "@/lib/desk-lounge";
import { useDemo } from "@/lib/demo/store";

/** Points for a sale. Asks for the customer first when nobody is chosen yet. */
export function Sale({ customerId: given = "", how: found = "email_search", bookingId = "", onDone }: { customerId?: string; how?: Found; bookingId?: string; onDone: () => void }) {
  const { state: s } = useDemo();
  const [customerId, setCustomer] = useState(s.customers.some((c) => c.id === given) ? given : "");
  const [how, setHow] = useState(found);
  if (!customerId) return <Card><CardContent><CustomerSearch onPick={(id, by) => { setCustomer(id); setHow(by); }} /></CardContent></Card>;
  return <SaleForm key={customerId} customerId={customerId} how={how} first={bookingId} onChange={() => setCustomer("")} onDone={onDone} />;
}

function SaleForm({ customerId, how, first, onChange, onDone }: { customerId: string; how: Found; first: string; onChange: () => void; onDone: () => void }) {
  const { state: s, now } = useDemo();
  const { show, swap } = usePanels();
  const absent = s.bookings.filter((b) => b.customerId === customerId && b.status === "confirmed" && toMs(b.day, startOf(b)) <= now);
  const c = getCustomer(s, customerId);
  const visits = s.bookings.filter((b) => b.customerId === customerId && b.status === "checked_in");
  const [bookingId, setBooking] = useState((visits.find((b) => b.id === first) ?? visits[0])?.id ?? "");
  const [lounge, setLounge] = useState(() => deskLounge(s.lounges.map((l) => l.id)));
  const [receipt, setReceipt] = useState("");
  const [bill, setBill] = useState("");
  const [other, setOther] = useState("");
  const [points, setPoints] = useState("");
  const [discount, setDiscount] = useState("");
  const [manual, setManual] = useState(false);
  const [added, setAdded] = useState<number | null>(null);
  useUnsaved(added === null && !!(receipt || bill || other));
  const visit = visits.find((b) => b.id === bookingId);
  const loungeId = visit?.loungeId ?? lounge;
  const gross = Number(bill);
  const vouchers = s.vouchers.filter((v) => v.status === "used" && v.receipt && v.receipt === receipt.trim().toUpperCase());
  const mismatch = !!loungeId && vouchers.some((v) => v.customerId !== customerId || v.loungeId !== loungeId);
  const savings = vouchers.reduce((sum, v) => sum + v.value, 0);
  const off = Number(other) || 0;
  const net = Math.round((gross - savings - off) * 100) / 100;
  const fee = visit ? toDeduct(s, visit) : 0;
  const total = s.settings.pointsBasis === "net" ? net : gross;
  const invalid = !loungeId || !!mismatch || off < 0 || net < 0 || !(total > 0);
  const used = receipt.trim() !== "" && receiptUsed(s, receipt);
  const waiting = s.vouchers.find((v) => v.code === discount);
  const unfinished = s.vouchers.filter((v) => v.customerId === customerId && v.loungeId === loungeId && ["locked", "awaiting_approval"].includes(v.status));

  if (added !== null)
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4">
          <p className="display">+{added} points</p>
          <Line className="w-full" label={c.name} detail="New balance">{balance(s, c.id).toLocaleString("en-PH")} points</Line>
          <div className="flex gap-2"><Button onClick={onDone}>Done</Button>{first ? <Button variant="outline" onClick={() => swap({ kind: "booking", customerId })}>Book next visit</Button> : <Button variant="outline" onClick={onChange}>Next customer</Button>}</div>
        </CardContent>
      </Card>
    );

  return (
    <div className="grid gap-3">
      <Card>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (invalid || used) return;
              const result = act((st, now) => creditPoints(st, now, { customerId, loungeId, receipt, bill: total, bookingId: visit?.id, method: how, discount: off }));
              if (result.ok) setAdded(result.value);
            }}
          >
            <FieldGroup>
              <div className="flex items-center justify-between gap-3"><div><p className="text-lg font-medium">{c.name}</p><p className="text-muted-foreground">{balance(s, c.id).toLocaleString("en-PH")} points</p></div><Button type="button" variant="ghost" onClick={onChange}>Change</Button></div>
              {absent.map((b) => (
                <Button key={b.id} type="button" variant="outline" onClick={() => show({ kind: "visit", id: b.id })}>
                  Review no-show · {dateLabel(b.day)}, {clock(startOf(b))}
                </Button>
              ))}
              {visits.length > 0 ? (
                <SelectField label="Visit" value={bookingId} onChange={setBooking} options={[...visits.map((b) => ({ value: b.id, label: `${bookingName(s, b)}, ${getLounge(s, b.loungeId).name}` })), { value: "", label: "A sale without a visit" }]} />
              ) : (
                <Line label="Visit"><span className="text-muted-foreground">None checked in</span></Line>
              )}
              {!visit && <SelectField label="Lounge" value={lounge} onChange={setLounge} options={[...(lounge ? [] : [{ value: "", label: "Choose" }]), ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />}
              {unfinished.map((v) => (
                <p key={v.code} role="status" className="rounded-2xl bg-muted p-4">
                  {peso(v.value)} from {v.code} isn’t marked as used yet. If it’s on this bill, <button type="button" onClick={() => show({ kind: "voucher", code: v.code })} className="cursor-pointer font-medium text-accent-foreground underline">finish it first</button>.
                </p>
              ))}
              <TextField label="POS receipt number" required autoComplete="off" value={receipt} onChange={setReceipt} error={used ? "This receipt has already earned points." : undefined} />
              <TextField label="Bill total" required inputMode="decimal" type="number" min="1" step="0.01" value={bill} onChange={setBill} hint="Before any discount or reservation fee" />
              <TextField label="Other discount (optional)" inputMode="decimal" type="number" min="0" step="0.01" value={other} onChange={setOther} hint="Given in the POS, not a voucher" />
              {mismatch ? <p role="alert" className="text-bad-foreground">This voucher receipt belongs to another customer or lounge.</p> : (
                <div className="flex flex-col gap-3 empty:hidden" aria-live="polite">
                  {vouchers.length > 0 && <Line label="Voucher" detail={vouchers.map((v) => v.code).join(", ")}>−{peso(savings)}</Line>}
                  {off > 0 && <Line label="Other discount">−{peso(off)}</Line>}
                  {fee > 0 && <Line label="Reservation fee" detail="Already paid">−{peso(fee)}</Line>}
                  {gross > 0 && (net < 0 ? <p role="alert" className="text-bad-foreground">The discounts are more than the bill.</p> : (
                    <Line className="border-t pt-4 text-lg font-medium" label={net >= fee ? "To pay" : "Excess fee"} detail={`Points count on ${peso(total)}, ${s.settings.pointsBasis === "net" ? "after" : "before"} discounts`}>{peso(Math.abs(net - fee))}</Line>
                  ))}
                </div>
              )}
              <Button size="cta" type="submit" disabled={used || !receipt.trim() || invalid}>{!loungeId ? "Choose a lounge" : `${visit ? "Complete and add" : "Add"}${invalid ? "" : ` ${pointsFor(s, total)}`} points`}</Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      {!manual ? <Button variant="ghost" className="h-12" onClick={() => setManual(true)}>Manual discount</Button> : <Card>
        <CardHeader><CardTitle>Manual discount</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          {waiting ? (
            waiting.status === "awaiting_customer" ? (
              <>
                <p className="text-muted-foreground">Code for the customer’s app</p>
                <p className="font-heading text-5xl font-medium tracking-[0.08em] tabular-nums">{waiting.confirmCode}</p>
              </>
            ) : waiting.status === "used" ? (
              <p>{peso(waiting.value)} taken off receipt {waiting.receipt}.</p>
            ) : waiting.status === "expired" ? (
              <>
                <p>Not confirmed in time, or not approved. The points went back.</p>
                <Button variant="outline" className="self-start" onClick={() => { setDiscount(""); setPoints(""); }}>Try again</Button>
              </>
            ) : (
              <>
                <p>The customer confirmed {peso(waiting.value)}.{waiting.status === "awaiting_approval" && " A manager has to approve it now."}</p>
                <Button className="self-start" onClick={() => show({ kind: "voucher", code: waiting.code })}>Continue</Button>
              </>
            )
          ) : (
            <>
              {c.verified ? (
                <>
                  <TextField label="Points to use" type="number" inputMode="numeric" min="1" value={points} onChange={setPoints} hint={Number(points) > 0 ? `${peso(worth(s, Number(points)))} off the bill` : "A manager approves every one"} />
                  <Button variant="outline" className="self-start" disabled={!loungeId || !(Number(points) > 0)} onClick={() => { const r = act((st, now) => requestDiscount(st, now, customerId, Number(points), loungeId)); if (r.ok) setDiscount(r.value); }}>Ask the customer</Button>
                </>
              ) : (
                <p>They need to verify their email first.</p>
              )}
            </>
          )}
        </CardContent>
      </Card>}
    </div>
  );
}
