"use client";

import { Glide } from "@/components/fluid/glide";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { AllergyBadge } from "@/components/allergy-badge";
import { Nothing, PageTitle } from "@/components/app-shell";
import { BookingStatusBadge } from "@/components/booking-status";
import { usePanels } from "@/components/panels";
import { CustomerSearch, type Found } from "@/components/customer-search";
import { ChangeEmail } from "@/components/customer/change-email";
import { Line } from "@/components/customer/screen";
import { VerifyEmail } from "@/components/customer/verify-email";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useUnsaved } from "@/components/unsaved";
import { act } from "@/lib/demo/act";
import { balance, bookingName, getCustomer, getLounge, memberNumber, noShows, peso, sendCode, startOf, toDeduct, visitCount, worth } from "@/lib/demo/rules";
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
      <PageTitle title="Customers" />
      <Card className="mb-3">
        <CardContent>
          <CustomerSearch onPick={(next, how) => router.replace(`/desk/customers?id=${next}&how=${how}`)} />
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
  const changed = notes !== c.notes || allergy !== c.allergy;
  useUnsaved(changed);
  const all = s.bookings.filter((b) => b.customerId === id).sort((a, b) => b.day.localeCompare(a.day) || startOf(b) - startOf(a));
  const today = all.filter((b) => b.day === s.day && b.status !== "cancelled");
  const vouchers = s.vouchers.filter((v) => v.customerId === id && ["active", "locked", "awaiting_approval", "awaiting_customer"].includes(v.status));
  const points = balance(s, id);
  const row = (b: Booking) => (
    <button key={b.id} data-glide type="button" onClick={() => show({ kind: "visit", id: b.id })} className="row flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 text-left">
      <span className="min-w-0 grow"><span className="block font-medium">{bookingName(s, b)}</span><span className="block text-sm text-muted-foreground">{dateLabel(b.day)}, {clock(startOf(b))}, {getLounge(s, b.loungeId).name}</span></span>
      {toDeduct(s, b) > 0 && b.status !== "completed" && <Badge variant="soft">Deduct {peso(toDeduct(s, b))}</Badge>}
      {b.status === "completed" ? <span className="text-sm text-muted-foreground">Completed</span> : <BookingStatusBadge status={b.status} />}
      {s.ledger.filter((e) => e.bookingId === b.id && e.kind === "earn").map((sale) => {
        const points = sale.points + s.ledger.filter((e) => e.bookingId === b.id && e.kind === "correction").reduce((sum, e) => sum + e.points, 0);
        return <span key={sale.id} className="basis-full wrap-anywhere text-sm text-muted-foreground">Receipt {sale.receipt} · {points >= 0 && "+"}{points} points</span>;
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
                <h2 className="flex items-center gap-1.5 font-heading text-2xl font-medium tracking-[-0.03em]">{c.name}{c.verified && <BadgeCheck role="img" aria-label="Verified" className="size-5 shrink-0 text-ok-foreground" strokeWidth={1.6} />}</h2>
                <p className="wrap-anywhere text-muted-foreground">{c.email}{c.mobile && <span className="block">{c.mobile}</span>}<span className="block tabular-nums">{memberNumber(c)}</span></p>
              </div>
              {c.allergy ? <AllergyBadge allergy={c.allergy} /> : <Badge variant="secondary">No allergy noted</Badge>}
              {!c.verified && <Badge variant="warn">Email not verified</Badge>}
            </div>
            <p className="aura rounded-2xl px-5 py-4 text-white">
              <span className="aura-light" aria-hidden="true" />
              <span className="block font-heading text-4xl leading-tight font-medium tracking-[-0.04em] tabular-nums">{points.toLocaleString("en-PH")}</span>
              <span className="text-[15px]">points, worth {peso(worth(s, points))}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => show({ kind: "points", customerId: id, how })}>Add points</Button>
              <Button variant="outline" onClick={() => show({ kind: "booking", customerId: id })}>New booking</Button>
              {!c.verified && <Button variant="outline" onClick={() => act((st, at) => sendCode(st, at, c.email, "receptionist")).ok && setVerifying(true)}>Verify email</Button>}
            </div>
          </CardContent>
        </Card>
        {today.length > 0 && <Card className="gap-3">
          <CardHeader><CardTitle>Today</CardTitle></CardHeader>
          <CardContent><Glide className="flex flex-col">{today.map(row)}</Glide></CardContent>
        </Card>}
        {vouchers.length > 0 && <Card className="gap-3">
          <CardHeader><CardTitle>{vouchers.length === 1 ? "Voucher" : "Vouchers"}</CardTitle></CardHeader>
          <CardContent className="flex flex-col">
            {vouchers.map((v) => (
              <div key={v.code} className="row flex flex-wrap items-center gap-3">
                <span className="grow"><span className="block font-medium">{peso(v.value)}</span><span className="block text-sm text-muted-foreground">{v.code}, {v.status === "active" ? `ends ${stamp(v.expires)}` : "at the counter"}</span></span>
                <Button variant="outline" onClick={() => show({ kind: "voucher", code: v.code })}>{v.status === "active" ? "Validate" : "Continue"}</Button>
              </div>
            ))}
          </CardContent>
        </Card>}
        <Card>
          <CardHeader><CardTitle>Details</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Line label="Visits">{visitCount(s, id)}</Line>
            <Line label="No-shows">{noShows(s, id)}</Line>
            {c.credit > 0 && <Line label="Store credit">{peso(c.credit)}</Line>}
            <Line label="Joined">{stamp(c.joined)}</Line>
            {c.verified && <Line label="Email verified">{c.verifiedAt ? stamp(c.verifiedAt) : "At registration"}</Line>}
            {c.privacy && <Line label="Privacy notice" detail={`Version ${c.privacy.version}`}>{stamp(c.privacy.at)}</Line>}
            <div className="pt-2"><ChangeEmail customerId={id} email={c.email} atCounter /></div>
          </CardContent>
        </Card>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <Card>
          <CardContent>
            <FieldGroup>
              <TextField label="Allergy" value={allergy} onChange={setAllergy} />
              <Field><FieldLabel htmlFor="notes">Notes</FieldLabel><Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
              {changed && <Button className="self-start" onClick={() => {
                const clean = { notes: notes.trim(), allergy: allergy.trim() };
                if (!act((st) => void Object.assign(getCustomer(st, id), clean), "Saved").ok) return;
                setNotes(clean.notes);
                setAllergy(clean.allergy);
              }}>Save</Button>}
            </FieldGroup>
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle>Visits</CardTitle></CardHeader>
          <CardContent className="-mx-3 flex max-h-120 flex-col overflow-y-auto px-9">{all.length ? <Glide className="flex flex-col">{all.map(row)}</Glide> : <p className="text-muted-foreground">No visits yet.</p>}</CardContent>
        </Card>
      </div>
      <VerifyEmail open={verifying} onOpenChange={setVerifying} atCounter />
    </div>
  );
}
