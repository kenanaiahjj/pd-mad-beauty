"use client";

import { Glide } from "@/components/fluid/glide";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Nothing, PageTitle } from "@/components/app-shell";
import { BookingStatusBadge } from "@/components/booking-status";
import { usePanels } from "@/components/panels";
import { CustomerSearch, type Found } from "@/components/customer-search";
import { ChangeEmail } from "@/components/customer/change-email";
import { VerifyEmail } from "@/components/customer/verify-email";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { act } from "@/lib/demo/act";
import { balance, bookingName, getCustomer, getLounge, noShows, peso, sendCode, startOf, toDeduct, visitCount, worth } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel, stamp } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";

export function CustomersScreen() {
  const { state } = useDemo();
  const router = useRouter();
  const query = useSearchParams();
  const id = query.get("id") ?? "";
  const customer = state.customers.find((c) => c.id === id);
  return (
    <>
      <PageTitle title="Find" accent="a customer" />
      <Card className="mb-3">
        <CardContent>
          <CustomerSearch onPick={(next, how) => router.replace(`/desk/customers?id=${next}&how=${how}`)}>
            {!id && <p className="text-muted-foreground">Scan the member QR, or search.</p>}
          </CustomerSearch>
        </CardContent>
      </Card>
      {customer ? <div className="@container"><CustomerCard key={customer.id} id={customer.id} how={query.get("how") === "qr" ? "qr" : undefined} /></div> : id && <Nothing>That customer no longer exists.</Nothing>}
    </>
  );
}

export function CustomerCard({ id, how }: { id: string; how?: Found }) {
  const { state: s } = useDemo();
  const c = getCustomer(s, id);
  const [notes, setNotes] = useState(c.notes);
  const [allergy, setAllergy] = useState(c.allergy);
  const [verifying, setVerifying] = useState(false);
  const { show } = usePanels();
  const all = s.bookings.filter((b) => b.customerId === id).sort((a, b) => b.day.localeCompare(a.day) || startOf(b) - startOf(a));
  const today = all.filter((b) => b.day === s.day && b.status !== "cancelled");
  const vouchers = s.vouchers.filter((v) => v.customerId === id && ["active", "locked", "awaiting_approval", "awaiting_customer"].includes(v.status));
  const points = balance(s, id);
  const row = (b: Booking) => (
    <button key={b.id} data-glide type="button" onClick={() => show({ kind: "visit", id: b.id })} className="row flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 text-left">
      <span className="min-w-0 grow"><span className="block font-medium">{bookingName(s, b)}</span><span className="block text-sm text-muted-foreground">{dateLabel(b.day)}, {clock(startOf(b))}, {getLounge(s, b.loungeId).name}</span></span>
      {toDeduct(s, b) > 0 && b.status !== "completed" && <Badge variant="soft">Deduct {peso(toDeduct(s, b))}</Badge>}
      <BookingStatusBadge status={b.status} />
      {s.ledger.filter((e) => e.bookingId === b.id && e.kind === "earn").map((sale) => {
        const points = sale.points + s.ledger.filter((e) => e.bookingId === b.id && e.kind === "correction").reduce((sum, e) => sum + e.points, 0);
        return <span key={sale.id} className="basis-full wrap-anywhere text-sm">Receipt {sale.receipt} · {points >= 0 && "+"}{points} points</span>;
      })}
    </button>
  );
  return (
    <div className="grid items-start gap-3 @4xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-3">
        <Card>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start gap-2">
              <div className="min-w-0 grow">
                <h2 className="font-heading text-2xl font-medium tracking-[-0.03em]">{c.name}</h2>
                <p className="wrap-anywhere text-muted-foreground">{c.email}{c.mobile && <span className="block">{c.mobile}</span>}</p>
              </div>
              {c.allergy && <Badge variant="bad">Allergy: {c.allergy}</Badge>}
              <Badge variant={c.verified ? "ok" : "warn"}>{c.verified ? "Verified" : "Pending verification"}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Joined {stamp(c.joined)}
              {c.verified && <span className="block">{c.verifiedAt ? `Verified ${stamp(c.verifiedAt)}` : "Verified at registration"}</span>}
              {c.privacy && <span className="block">Privacy notice {c.privacy.version} accepted {stamp(c.privacy.at)}</span>}
            </p>
            <p className="aura rounded-[24px] px-5 py-4 text-white">
              <span className="aura-light" aria-hidden="true" />
              <span className="block font-heading text-4xl leading-tight font-medium tracking-[-0.04em] tabular-nums">{points.toLocaleString("en-PH")}</span>
              <span className="text-[15px]">points, worth {peso(worth(s, points))}</span>
            </p>
            <p className="text-muted-foreground">{visitCount(s, id)} visits, {noShows(s, id)} no-shows{c.credit > 0 && `, ${peso(c.credit)} store credit`}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => show({ kind: "points", customerId: id, how })}>Add points</Button>
              <Button variant="outline" onClick={() => show({ kind: "booking", customerId: id })}>New booking</Button>
              {!c.verified && <Button variant="outline" onClick={() => act((st, at) => sendCode(st, at, c.email, "receptionist")).ok && setVerifying(true)}>Verify email</Button>}
              <ChangeEmail customerId={id} email={c.email} atCounter />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Today</CardTitle></CardHeader>
          <CardContent className="flex flex-col">{today.length ? <Glide className="flex flex-col">{today.map(row)}</Glide> : <p className="text-muted-foreground">No booking today.</p>}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Active voucher</CardTitle></CardHeader>
          <CardContent className="flex flex-col">
            {vouchers.map((v) => (
              <div key={v.code} className="row flex flex-wrap items-center gap-3">
                <span className="grow"><span className="font-medium">{peso(v.value)}</span>, {v.code}<span className="block text-sm text-muted-foreground">{v.status === "active" ? `Ends ${stamp(v.expires)}` : "At the counter"}</span></span>
                <Button variant="outline" onClick={() => show({ kind: "voucher", code: v.code })}>Open</Button>
              </div>
            ))}
            {!vouchers.length && <p className="text-muted-foreground">None right now.</p>}
          </CardContent>
        </Card>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <Card>
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent>
            <FieldGroup>
              <TextField label="Allergy" value={allergy} onChange={setAllergy} />
              <Field><FieldLabel htmlFor="notes">Notes</FieldLabel><Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
              <Button variant="outline" className="self-start" disabled={notes === c.notes && allergy === c.allergy} onClick={() => act((st) => void Object.assign(getCustomer(st, id), { notes: notes.trim(), allergy: allergy.trim() }), "Saved")}>Save</Button>
            </FieldGroup>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Visits</CardTitle></CardHeader>
          <CardContent className="-mx-3 flex max-h-120 flex-col overflow-y-auto px-9">{all.length ? <Glide className="flex flex-col">{all.map(row)}</Glide> : <p className="text-muted-foreground">No visits yet.</p>}</CardContent>
        </Card>
      </div>
      <VerifyEmail open={verifying} onOpenChange={setVerifying} atCounter />
    </div>
  );
}
