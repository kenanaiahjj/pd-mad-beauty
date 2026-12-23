"use client";

import { useState } from "react";
import { PageTitle, Toolbar } from "@/components/app-shell";
import { FEE } from "@/components/booking-status";
import { DataTable } from "@/components/data-table";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { bookingName, getBooking, getCustomer, getLounge, paidLeft, peso, refund, refundSplit } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { dateLabel, stamp } from "@/lib/demo/time";

export function FeesScreen() {
  const { state: s } = useDemo();
  const [query, setQuery] = useState("");
  const [lounge, setLounge] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const rows = s.payments
    .filter((p) => getCustomer(s, p.customerId).name.toLowerCase().includes(query.trim().toLowerCase()) && (!lounge || p.loungeId === lounge) && (!status || (status === "failed" ? p.status === "failed" : p.status === "paid" && getBooking(s, p.bookingId).feeStatus === status)))
    .sort((a, b) => b.at - a.at);
  const booking = s.bookings.find((b) => b.id === open);
  const refundable = (id: string) => {
    const b = getBooking(s, id);
    const amount = paidLeft(s, id);
    return b.feeStatus === "credited" ? Math.min(amount, b.creditRemaining ?? amount, getCustomer(s, b.customerId).credit) : amount;
  };
  const left = booking ? refundable(booking.id) : 0;
  const split = booking && Number(amount) > 0 && Number(amount) <= left ? refundSplit(s, booking.id, Number(amount)) : null;
  const method = split?.parts.find((x) => x.payment.method !== "Store credit")?.payment.method;
  const goes = split && [split.cash > 0 && `${peso(split.cash)} to ${method}`, split.credit > 0 && `${peso(split.credit)} to store credit`].filter(Boolean).join(" and ");
  return (
    <>
      <PageTitle title="Fees" accent="and refunds" />
      <Toolbar>
            <TextField compact label="Search customers" placeholder="Search customers" type="search" value={query} onChange={setQuery} />
            <SelectField compact label="Lounge" value={lounge} onChange={setLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
            <SelectField compact label="Status" value={status} onChange={setStatus} options={[{ value: "", label: "All payments" }, ...(["paid", "credited", "forfeited", "partly_refunded", "refunded"] as const).map((k) => ({ value: k, label: FEE[k] })), { value: "failed", label: "Failed payment" }]} />
      </Toolbar>
      <Card>
        <CardContent>
          <DataTable
            stack="full"
            page={50}
            empty={s.payments.length ? "No payments match." : "No payments yet."}
            head={[{ label: "Customer" }, { label: "Visit" }, { label: "Paid" }, { label: "Method" }, { label: "Amount", right: true }, { label: "Status" }, { label: "" }]}
            rows={rows.map((p) => {
              const b = getBooking(s, p.bookingId);
              const refunded = p.refunds.reduce((n, r) => n + r.amount, 0);
              return {
                key: p.id,
                sort: [getCustomer(s, p.customerId).name, b.day, p.at, p.method, p.amount],
                cells: [
                  getCustomer(s, p.customerId).name, <span key="v" className="block min-w-44 whitespace-normal">{bookingName(s, b)}<span className="block text-sm text-muted-foreground">{getLounge(s, p.loungeId).name}, {dateLabel(b.day)}</span></span>, stamp(p.at), p.method,
                  <div key="amount">{peso(p.amount)}
                    {p.providerFee != null && <p className="text-sm text-muted-foreground">Charge {peso(p.providerFee)}</p>}
                    {p.settlementDay && <p className="text-sm text-muted-foreground">Expected {dateLabel(p.settlementDay)}</p>}
                  </div>,
                  <span key="s" className="flex flex-col items-start gap-1">{p.status === "failed" ? <Badge variant="bad">Failed</Badge> : b.feeStatus === "paid" ? "Paid" : <Badge variant="secondary">{FEE[b.feeStatus]}</Badge>}{refunded > 0 && <span className="text-sm text-muted-foreground whitespace-normal">{peso(refunded)} back: {[...new Set(p.refunds.map((r) => r.reason))].join(", ")}</span>}</span>,
                  p.status === "paid" && refundable(b.id) > 0 && <Button key="b" variant="ghost" onClick={() => { setOpen(b.id); setAmount(String(refundable(b.id))); setReason(""); }}>Refund</Button>,
                ],
              };
            })}
          />
        </CardContent>
      </Card>
      <Dialog disablePointerDismissal open={!!booking} onOpenChange={(v) => !v && setOpen("")}>
        {booking && (
          <DialogContent>
            <DialogHeader><DialogTitle>Refund {getCustomer(s, booking.customerId).name}</DialogTitle><DialogDescription>Up to {peso(left)}{booking.feeStatus === "credited" && ", taken from store credit"}</DialogDescription></DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); if (act((st, now) => refund(st, now, booking.id, Number(amount), reason), ({ cash, credit }) => !credit ? "Refund recorded" : cash ? `${peso(cash)} refunded, ${peso(credit)} returned as store credit` : `${peso(credit)} returned as store credit`).ok) setOpen(""); }}>
              <FieldGroup>
                <TextField label="Amount" type="number" min="1" max={left} step="0.01" required value={amount} onChange={setAmount} hint={Number(amount) < left ? "Partial refund" : "Full refund"} />
                <TextField label="Reason" required value={reason} onChange={setReason} />
                {split && <p aria-live="polite">Returns {goes}.{split.credit > 0 && " To send that part as money, refund the original visit next."}</p>}
                <Button size="cta" type="submit" disabled={!reason.trim() || !(Number(amount) > 0)}>Refund {Number(amount) > 0 && peso(Number(amount))}</Button>
                <p className="text-center text-sm text-muted-foreground">Preview only. No money moves.</p>
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
