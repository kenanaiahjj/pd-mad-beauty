"use client";

import Link from "next/link";
import { useState } from "react";
import { Glide } from "@/components/fluid/glide";
import { Tabs, TabsItem, TabsPanel } from "@/components/fluid/tabs";
import { PageTitle } from "@/components/app-shell";
import { usePanels } from "@/components/panels";
import { BookingStatusBadge } from "@/components/booking-status";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable } from "@/components/data-table";
import { amount, Figure, Figures, Progress, Task } from "@/components/overview";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { act } from "@/lib/demo/act";
import { daily } from "@/lib/demo/reports";
import { bookingName, decideVoucher, getCustomer, getLounge, peso, reconcile, startOf, toDeduct } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, fullDate, longDay } from "@/lib/demo/time";

// Keeps the list about as tall as the tasks beside it
const SHOWN = 3;

export function TodayScreen() {
  const { state: s } = useDemo();
  const { show } = usePanels();
  const [declining, setDeclining] = useState("");
  const approvals = s.vouchers.filter((v) => v.status === "awaiting_approval");
  const problems = reconcile(s, s.day).filter((r) => r.problem && r.problem !== "Waiting for approval" && !r.resolved).length;
  const reviews = s.bookings.filter((b) => b.status === "pending_review").length;
  const tasks = approvals.length + (problems ? 1 : 0) + (reviews ? 1 : 0);
  const next = s.bookings.filter((b) => b.day === s.day && ["confirmed", "pending_fee", "pending_review"].includes(b.status)).sort((a, b) => startOf(a) - startOf(b));
  const { lounges, staff } = daily(s, s.day);
  // Added up by lounge, because a visit with two staff appears twice in the staff list
  const total = (key: "bookings" | "checkedIn" | "fees" | "toDeduct") => lounges.reduce((sum, l) => sum + l[key], 0);
  return (
    <>
      <PageTitle title={`${longDay(s.day)},`} accent={fullDate(s.day)} note={next.length ? `${next.length} ${next.length === 1 ? "visit" : "visits"} still to arrive` : "No more arrivals today"}>
        <Figures>
          <Figure label="Checked in">{total("checkedIn")} <span className="text-base font-normal text-muted-foreground">of {total("bookings")}</span></Figure>
          <Figure label="Fees paid">{peso(total("fees"))}</Figure>
          <Figure label="Deduct from bills">{peso(total("toDeduct"))}</Figure>
        </Figures>
      </PageTitle>
      <div className="@container"><div className="grid min-w-0 gap-3 @min-[54rem]:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0 gap-3">
          <CardHeader><CardTitle>Needs you {tasks > 0 && <span className="font-normal text-muted-foreground">{tasks}</span>}</CardTitle></CardHeader>
          <CardContent>
            {approvals.map((v) => {
              const name = getCustomer(s, v.customerId).name;
              return (
                <Task key={v.code} title={`${peso(v.value)} ${v.scenario === "a" ? "manual discount" : "voucher"} for ${name}`} note={`${getLounge(s, v.loungeId).name}, needs your approval`}>
                  <Button variant="ghost" aria-label={`Decline for ${name}`} onClick={() => setDeclining(v.code)}>Decline</Button>
                  <Button aria-label={`Approve for ${name}`} onClick={() => act((st, now) => decideVoucher(st, now, v.code, true), "Approved")}>Approve</Button>
                  <ConfirmDialog open={declining === v.code} onOpenChange={(open) => setDeclining(open ? v.code : "")} title={`Decline ${peso(v.value)} for ${name}?`} note={`${v.points.toLocaleString("en-PH")} points go back to them.`} action="Decline" onConfirm={() => act((st, now) => decideVoucher(st, now, v.code, false), "Declined. The points went back.")} />
                </Task>
              );
            })}
            {problems > 0 && <Task title={`${problems} ${problems === 1 ? "redemption doesn’t" : "redemptions don’t"} match the POS`} note="Compare the receipts in Reconciliation"><Link href="/admin/reconciliation" aria-label="Check reconciliation" className={buttonVariants({ variant: "outline" })}>Check</Link></Task>}
            {reviews > 0 && <Task title={`${reviews} ${reviews === 1 ? "drip" : "drips"} waiting for clinical review`} note="With the nurse or doctor. Nothing for you to do yet." />}
            {!tasks && <p className="text-muted-foreground">Nothing right now.</p>}
          </CardContent>
        </Card>
        <Card className="min-w-0 gap-3">
          <CardHeader><CardTitle>Arriving next</CardTitle></CardHeader>
          <CardContent>
            <Glide className="flex flex-col">{next.slice(0, SHOWN).map((b) => (
              <button key={b.id} data-glide type="button" onClick={() => show({ kind: "visit", id: b.id })} className="row flex cursor-pointer gap-4 text-left">
                <span className="w-17 shrink-0 font-medium whitespace-nowrap tabular-nums">{clock(startOf(b))}</span>
                <span className="min-w-0 grow">
                  <span className="block font-medium break-words">{getCustomer(s, b.customerId).name}</span>
                  <span className="block text-sm text-muted-foreground">{bookingName(s, b)}, {getLounge(s, b.loungeId).name}</span>
                  {(b.status !== "confirmed" || toDeduct(s, b) > 0) && <span className="flex flex-wrap gap-1.5 pt-1.5">{b.status !== "confirmed" && <BookingStatusBadge status={b.status} />}{toDeduct(s, b) > 0 && <Badge variant="soft">Deduct {peso(toDeduct(s, b))}</Badge>}</span>}
                </span>
              </button>
            ))}</Glide>
            {next.length > SHOWN && <Link href="/admin/bookings" className={buttonVariants({ variant: "outline", className: "mt-3 w-full" })}>See all {next.length}</Link>}
            {!next.length && <p className="text-muted-foreground">No more arrivals today.</p>}
          </CardContent>
        </Card>
        <DayTable lounges={lounges} staff={staff} />
      </div></div>
    </>
  );
}

type Row = ReturnType<typeof daily>["staff"][number];

/** The day in four columns. Reports has every column. */
function DayTable({ lounges, staff }: { lounges: Row[]; staff: Row[] }) {
  const [tab, setTab] = useState(0);
  return (
    <Card className="min-w-0 gap-3 @min-[54rem]:col-span-2">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>Today by {tab ? "staff" : "lounge"}</CardTitle>
        <Tabs aria-label="Group today by" idPrefix="today" selectedIndex={tab} onSelect={setTab} className="mx-0 my-0 rounded-full bg-fill-strong p-1 [--muted-foreground:var(--foreground)]">
          <TabsItem index={0} label="Lounge" />
          <TabsItem index={1} label="Staff" />
        </Tabs>
      </CardHeader>
      <CardContent>
        {[lounges, staff].map((rows, i) => (
          <TabsPanel key={i} idPrefix="today" index={i} selectedIndex={tab}>
            <DataTable
              page={10}
              head={[{ label: i ? "Staff" : "Lounge" }, { label: "Checked in" }, { label: "Fees paid", right: true }, { label: "Deduct from bills", right: true }]}
              rows={rows.map((r, n) => ({ key: `${r.name}${n}`, cells: [<span key="n" className="block">{r.name}{r.group && <span className="block text-sm font-normal text-muted-foreground">{r.group}</span>}</span>, <Progress key="p" done={r.checkedIn} of={r.bookings} />, amount(r.fees), amount(r.toDeduct)] }))}
            />
            {i === 1 && <p className="pt-3 text-sm text-muted-foreground">A visit with two staff counts for both. Its fee appears under the first.</p>}
          </TabsPanel>
        ))}
      </CardContent>
    </Card>
  );
}
