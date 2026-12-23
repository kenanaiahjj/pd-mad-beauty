"use client";

import { Glide } from "@/components/fluid/glide";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { AuraLight } from "@/components/customer/aura-light";
import { AllergyBadge } from "@/components/allergy-badge";
import { Nothing, PageTitle } from "@/components/app-shell";
import { BookingStatusBadge } from "@/components/booking-status";
import { OpenPanel, usePanels } from "@/components/panels";
import type { Found } from "@/components/customer-search";
import { DataTable } from "@/components/data-table";
import { ScanButton } from "@/components/scan-button";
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
import { saveNotes } from "@/lib/demo/catalog";
import { EditCustomer } from "./edit-customer";
import { balance, bookingName, codeWaiting, getCustomer, getLounge, memberNumber, noShows, peso, readyToPay, searchCustomers, sendCode, startOf, toDeduct, visitCount, worth } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel, fullDate, stamp, toMs } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";

export function CustomersScreen() {
  const { state: s, now } = useDemo();
  const { show } = usePanels();
  const link = useSearchParams();
  const [query, setQuery] = useState("");
  const id = link.get("id") ?? "";
  const known = s.customers.some((c) => c.id === id);

  /** A scan, or a barcode reader typing the member code, opens the card right away. */
  function change(value: string, scanned = false) {
    const [only] = searchCustomers(s, value);
    if (only && (scanned || value.toLowerCase().startsWith("mad:"))) {
      setQuery("");
      return show({ kind: "customer", id: only.id, how: "qr" });
    }
    setQuery(value);
  }

  const visits = s.bookings.filter((b) => b.status !== "cancelled" && b.status !== "no_show").sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b));
  const rows = (query.trim() ? searchCustomers(s, query) : s.customers)
    .map((c) => {
      const own = visits.filter((b) => b.customerId === c.id);
      const next = own.find((b) => b.day >= s.day && b.status !== "completed");
      return { c, next, visit: next ?? own.at(-1) };
    })
    // Whoever comes next is at the top
    .sort((x, y) => Number(!x.next) - Number(!y.next) || (x.next && y.next ? toMs(x.next.day, startOf(x.next)) - toMs(y.next.day, startOf(y.next)) : x.c.name.localeCompare(y.c.name)));

  return (
    <>
      <PageTitle title="Customers"><Button onClick={() => show({ kind: "register" })}>New customer</Button></PageTitle>
      {id && (known ? <OpenPanel key={id} at="/desk/customers" panel={{ kind: "customer", id, how: link.get("how") === "qr" ? "qr" : undefined }} /> : <div className="pb-3"><Nothing>That customer no longer exists.</Nothing></div>)}
      <div className="flex items-center gap-2 pb-4">
        <TextField compact label="Search customers" placeholder="Name, email or mobile" type="search" autoComplete="off" value={query} onChange={(v) => change(v)} className="max-w-sm" />
        <ScanButton className="h-11" onScan={(v) => change(v, true)} />
      </div>
      <Card>
        <CardContent>
          <DataTable
            page={30}
            empty={s.customers.length ? "No customer found." : "No customers yet."}
            head={[{ label: "Name" }, { label: "Mobile", usual: "None" }, { label: "Visit" }, { label: "Points", right: true }, { label: "" }]}
            rows={rows.map(({ c, next, visit }) => {
              const open = () => show({ kind: "customer", id: c.id, how: "email_search" });
              const today = visit?.day === s.day;
              return {
                key: c.id,
                open,
                sort: [c.name, undefined, next ? toMs(next.day, startOf(next)) - now : visit ? toMs(visit.day, startOf(visit)) : 0, balance(s, c.id)],
                cells: [
                  <span key="n" className="block min-w-0"><span className="block">{c.name}</span><span className="block text-sm font-normal wrap-anywhere text-muted-foreground">{c.email}</span>{(c.allergy || !c.verified) && <span className="flex flex-wrap gap-1.5 pt-1.5 font-normal">{c.allergy && <AllergyBadge allergy={c.allergy} />}{!c.verified && <Badge variant="warn">Email not verified</Badge>}</span>}</span>,
                  c.mobile || "None",
                  visit ? <span key="v" className="block"><span className={today ? "block font-medium text-foreground" : "block"}>{today ? "Today" : dateLabel(visit.day)}, {clock(startOf(visit))}</span><span className="block text-sm text-muted-foreground">{next ? (next.status === "checked_in" ? (readyToPay(next) ? "Ready to pay" : "In the lounge") : "Next") : "Last"}</span></span> : "None yet",
                  balance(s, c.id).toLocaleString("en-PH"),
                  <Button key="o" variant="ghost" aria-label={`Open ${c.name}`} onClick={open}>Open</Button>,
                ],
              };
            })}
          />
        </CardContent>
      </Card>
    </>
  );
}

export function CustomerCard({ id, how }: { id: string; how?: Found }) {
  const { state: s } = useDemo();
  const c = getCustomer(s, id);
  const [notes, setNotes] = useState(c.notes);
  const [allergy, setAllergy] = useState(c.allergy);
  const [verifying, setVerifying] = useState(false);
  const { show, close } = usePanels();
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
              <AuraLight still />
              <span className="block font-heading text-4xl leading-tight font-medium tracking-[-0.04em] tabular-nums">{points.toLocaleString("en-PH")}</span>
              <span className="text-[15px]">points, worth {peso(worth(s, points))}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => show({ kind: "points", customerId: id, how })}>Add points</Button>
              <Button variant="outline" onClick={() => show({ kind: "booking", customerId: id })}>New booking</Button>
              {!c.verified && <Button variant="outline" onClick={() => act((st, at) => { if (!codeWaiting(st, at, c.email)) sendCode(st, at, c.email, "receptionist"); }).ok && setVerifying(true)}>Verify email</Button>}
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
          <CardHeader className="flex items-center justify-between"><CardTitle>Details</CardTitle><EditCustomer id={id} onRemoved={close} /></CardHeader>
          <CardContent className="flex flex-col gap-3">
            {c.birthday && <Line label="Birthday">{fullDate(c.birthday)}</Line>}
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
                if (!act((st) => saveNotes(st, id, clean), "Saved").ok) return;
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
